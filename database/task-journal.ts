// Phase 2 (P2): durable task journal schema + CRUD + checkpoints + recovery.
import fs from 'node:fs';
import { getDb, run, query, saveDatabase } from './index';

export const TASK_JOURNAL_VERSION = 2;

export const TASK_JOURNAL_SCHEMA = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  applied_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  prompt TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'queued',
  priority TEXT NOT NULL DEFAULT 'normal',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  started_at INTEGER,
  finished_at INTEGER,
  current_step INTEGER NOT NULL DEFAULT 0,
  total_steps INTEGER NOT NULL DEFAULT 0,
  result TEXT,
  error TEXT,
  cancelled INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS task_steps (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  step_index INTEGER NOT NULL,
  tool TEXT NOT NULL DEFAULT '',
  args TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  result TEXT,
  error TEXT,
  started_at INTEGER,
  finished_at INTEGER,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS task_events (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  ts INTEGER NOT NULL,
  type TEXT NOT NULL,
  data TEXT,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS task_checkpoints (
  id TEXT PRIMARY KEY,
  task_id TEXT NOT NULL,
  step_index INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  input_summary TEXT,
  output_summary TEXT,
  artifact_refs TEXT,
  verification TEXT,
  FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_task_steps_task ON task_steps(task_id);
CREATE INDEX IF NOT EXISTS idx_task_events_task ON task_events(task_id);
CREATE INDEX IF NOT EXISTS idx_task_checkpoints_task ON task_checkpoints(task_id);
`;

export function applyTaskJournalMigrations(): void {
  const db = getDb();
  db.exec(TASK_JOURNAL_SCHEMA);
  // record all migration versions up to TASK_JOURNAL_VERSION
  for (let v = 1; v <= TASK_JOURNAL_VERSION; v++) {
    const rows = query('SELECT version FROM schema_migrations WHERE version = ?', [v]);
    if (rows.length === 0) {
      run('INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)', [v, Date.now()]);
    }
  }
  saveDatabase(true);
}

export function taskJournalVersion(): number {
  const rows = query('SELECT MAX(version) AS v FROM schema_migrations');
  return (rows[0]?.v as number) || 0;
}

// ---------- Task CRUD ----------
export interface TaskRecord {
  id: string;
  title: string;
  prompt: string;
  status: string;
  priority: string;
  createdAt: number;
  updatedAt: number;
  startedAt: number | null;
  finishedAt: number | null;
  currentStep: number;
  totalSteps: number;
  result: string | null;
  error: string | null;
  cancelled: boolean;
}

function rowToTask(r: any): TaskRecord {
  return {
    id: r.id,
    title: r.title,
    prompt: r.prompt,
    status: r.status,
    priority: r.priority,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    startedAt: r.started_at,
    finishedAt: r.finished_at,
    currentStep: r.current_step,
    totalSteps: r.total_steps,
    result: r.result,
    error: r.error,
    cancelled: r.cancelled === 1,
  };
}

export function createTask(id: string, title: string, prompt: string, priority = 'normal'): TaskRecord {
  const now = Date.now();
  run('INSERT INTO tasks (id, title, prompt, status, priority, created_at, updated_at) VALUES (?,?,?,?,?,?,?)',
    [id, title, prompt, 'queued', priority, now, now]);
  saveDatabase();
  return getTask(id)!;
}

export function getTask(id: string): TaskRecord | null {
  const rows = query('SELECT * FROM tasks WHERE id = ?', [id]);
  if (rows.length === 0) return null;
  return rowToTask(rows[0]);
}

export function listTasks(status?: string): TaskRecord[] {
  const rows = status
    ? query('SELECT * FROM tasks WHERE status = ? ORDER BY created_at ASC', [status])
    : query('SELECT * FROM tasks ORDER BY created_at ASC', []);
  return rows.map(rowToTask);
}

export function updateTaskStatus(id: string, status: string, extra: { error?: string; result?: string; currentStep?: number; totalSteps?: number; cancelled?: boolean; startedAt?: number } = {}): void {
  const now = Date.now();
  const sets: string[] = ['status = ?', 'updated_at = ?'];
  const params: any[] = [status, now];
  if (extra.error !== undefined) { sets.push('error = ?'); params.push(extra.error); }
  if (extra.result !== undefined) { sets.push('result = ?'); params.push(extra.result); }
  if (extra.currentStep !== undefined) { sets.push('current_step = ?'); params.push(extra.currentStep); }
  if (extra.totalSteps !== undefined) { sets.push('total_steps = ?'); params.push(extra.totalSteps); }
  if (extra.cancelled !== undefined) { sets.push('cancelled = ?'); params.push(extra.cancelled ? 1 : 0); }
  if (status === 'running' && extra.startedAt === undefined) {
    // set started_at if not already
    const t = getTask(id);
    if (t && !t.startedAt) { sets.push('started_at = ?'); params.push(now); }
  }
  if (status === 'completed' || status === 'failed' || status === 'aborted' || status === 'cancelled') {
    sets.push('finished_at = ?'); params.push(now);
  }
  params.push(id);
  run(`UPDATE tasks SET ${sets.join(', ')} WHERE id = ?`, params);
  saveDatabase();
}

export function appendTaskEvent(taskId: string, type: string, data?: Record<string, unknown>): void {
  const id = `evt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  run('INSERT INTO task_events (id, task_id, ts, type, data) VALUES (?,?,?,?,?)',
    [id, taskId, Date.now(), type, data ? JSON.stringify(data) : null]);
  saveDatabase();
}

export function listTaskEvents(taskId: string): Array<{ id: string; ts: number; type: string; data: any }> {
  const rows = query('SELECT * FROM task_events WHERE task_id = ? ORDER BY ts ASC', [taskId]);
  return rows.map((r: any) => ({
    id: r.id, ts: r.ts, type: r.type,
    data: r.data ? JSON.parse(r.data) : null,
  }));
}

// ---------- Steps ----------
export function upsertTaskStep(taskId: string, stepIndex: number, tool: string, args: Record<string, unknown> | null, status: string, result?: unknown, error?: string): void {
  const id = `${taskId}_step_${stepIndex}`;
  const existing = query('SELECT id FROM task_steps WHERE id = ?', [id]);
  const now = Date.now();
  if (existing.length === 0) {
    run('INSERT INTO task_steps (id, task_id, step_index, tool, args, status, result, error, started_at) VALUES (?,?,?,?,?,?,?,?,?)',
      [id, taskId, stepIndex, tool, args ? JSON.stringify(args) : null, status, result !== undefined ? JSON.stringify(result) : null, error || null, now]);
  } else {
    run('UPDATE task_steps SET status=?, result=?, error=?, finished_at=? WHERE id=?',
      [status, result !== undefined ? JSON.stringify(result) : null, error || null, now, id]);
  }
  saveDatabase();
}

// ---------- Checkpoints ----------
export interface Checkpoint {
  id: string;
  taskId: string;
  stepIndex: number;
  createdAt: number;
  inputSummary?: string;
  outputSummary?: string;
  artifactRefs?: string[];
  verification?: string;
}

export function saveCheckpoint(cp: Omit<Checkpoint, 'id' | 'createdAt'> & { id?: string; createdAt?: number }): Checkpoint {
  const id = cp.id || `cp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const createdAt = cp.createdAt || Date.now();
  run('INSERT INTO task_checkpoints (id, task_id, step_index, created_at, input_summary, output_summary, artifact_refs, verification) VALUES (?,?,?,?,?,?,?,?)',
    [id, cp.taskId, cp.stepIndex, createdAt, cp.inputSummary || null, cp.outputSummary || null,
      cp.artifactRefs ? JSON.stringify(cp.artifactRefs) : null, cp.verification || null]);
  saveDatabase();
  return { id, taskId: cp.taskId, stepIndex: cp.stepIndex, createdAt, inputSummary: cp.inputSummary, outputSummary: cp.outputSummary, artifactRefs: cp.artifactRefs, verification: cp.verification };
}

export function getLatestCheckpoint(taskId: string): Checkpoint | null {
  const rows = query('SELECT * FROM task_checkpoints WHERE task_id = ? ORDER BY step_index DESC, created_at DESC LIMIT 1', [taskId]);
  if (rows.length === 0) return null;
  const r = rows[0];
  return {
    id: r.id, taskId: r.task_id, stepIndex: r.step_index, createdAt: r.created_at,
    inputSummary: r.input_summary, outputSummary: r.output_summary,
    artifactRefs: r.artifact_refs ? JSON.parse(r.artifact_refs) : undefined,
    verification: r.verification,
  };
}

export function listCheckpoints(taskId: string): Checkpoint[] {
  const rows = query('SELECT * FROM task_checkpoints WHERE task_id = ? ORDER BY step_index ASC', [taskId]);
  return rows.map((r: any) => ({
    id: r.id, taskId: r.task_id, stepIndex: r.step_index, createdAt: r.created_at,
    inputSummary: r.input_summary, outputSummary: r.output_summary,
    artifactRefs: r.artifact_refs ? JSON.parse(r.artifact_refs) : undefined,
    verification: r.verification,
  }));
}

// ---------- Crash recovery ----------
export interface InterruptedTask { id: string; status: string; currentStep: number; }

export function findInterruptedTasks(): InterruptedTask[] {
  const rows = query("SELECT id, status, current_step FROM tasks WHERE status IN ('running','queued')", []);
  return rows.map((r: any) => ({ id: r.id, status: r.status, currentStep: r.current_step }));
}

export function markInterruptedTasksBlocked(): number {
  const interrupted = findInterruptedTasks();
  for (const t of interrupted) {
    updateTaskStatus(t.id, 'blocked', { error: 'Interrupted by process restart; not assumed completed.' });
    appendTaskEvent(t.id, 'interrupted', { previousStatus: t.status, currentStep: t.currentStep });
  }
  return interrupted.length;
}

// ---------- Task dependency validation (durable store) ----------
export function validateTaskDependencies(taskId: string): { ok: boolean; missing: string[] } {
  const t = getTask(taskId);
  if (!t) return { ok: false, missing: ['task not found'] };
  // dependencies are stored in... task record has no deps field in schema.
  // Dependencies are validated at the backlog level (autopilot/tasks.ts).
  // Here we only confirm the task exists.
  return { ok: true, missing: [] };
}

// ---------- Retention / cleanup ----------
export function cleanupOldTasks(olderThanMs: number): number {
  const cutoff = Date.now() - olderThanMs;
  const rows = query("SELECT id FROM tasks WHERE status IN ('completed','verified','failed','aborted','cancelled','blocked') AND finished_at IS NOT NULL AND finished_at < ?", [cutoff]);
  let n = 0;
  for (const r of rows) {
    run('DELETE FROM task_events WHERE task_id = ?', [r.id]);
    run('DELETE FROM task_steps WHERE task_id = ?', [r.id]);
    run('DELETE FROM task_checkpoints WHERE task_id = ?', [r.id]);
    run('DELETE FROM tasks WHERE id = ?', [r.id]);
    n++;
  }
  saveDatabase(true);
  return n;
}

// ---------- Resume orchestration (safe) ----------
export interface ResumeOutcome {
  taskId: string;
  resumable: boolean;
  reason: string;
  resumeFromStep: number;
  checkpoint: Checkpoint | null;
  requiresConfirmation: boolean;
  /** Whether the task was actually transitioned to 'running' (only if resumable & confirmed). */
  started: boolean;
}

export function startResume(taskId: string, confirm: boolean): ResumeOutcome {
  const plan = buildResumePlan(taskId);
  if (!plan.resumable) {
    return { ...plan, started: false };
  }
  if (plan.requiresConfirmation && !confirm) {
    return { ...plan, started: false, reason: 'confirmation required' };
  }
  // transition to running
  updateTaskStatus(taskId, 'running');
  appendTaskEvent(taskId, 'resumed', { resumeFromStep: plan.resumeFromStep });
  return { ...plan, started: true };
}

// ---------- Migration safety: backup before migrate ----------
export function backupDatabaseFile(dbPath: string): string | null {
  try {
    if (!fs.existsSync(dbPath)) return null;
    const bak = dbPath + '.backup.' + Date.now();
    fs.copyFileSync(dbPath, bak);
    return bak;
  } catch {
    return null;
  }
}
export function canResume(taskId: string): { ok: boolean; reason: string } {
  const t = getTask(taskId);
  if (!t) return { ok: false, reason: 'task not found' };
  if (t.status === 'completed' || t.status === 'verified') return { ok: false, reason: 'already completed' };
  if (t.cancelled) return { ok: false, reason: 'task was cancelled' };
  // unknown outcome tasks must not be blindly retried
  if (t.status === 'blocked' && t.error && /execution_unknown/i.test(t.error)) {
    return { ok: false, reason: 'outcome unknown; manual reconciliation required' };
  }
  return { ok: true, reason: 'resumable' };
}

export interface ResumePlan {
  taskId: string;
  resumable: boolean;
  reason: string;
  resumeFromStep: number;
  checkpoint: Checkpoint | null;
  requiresConfirmation: boolean;
}

export function buildResumePlan(taskId: string): ResumePlan {
  const t = getTask(taskId);
  if (!t) {
    return { taskId, resumable: false, reason: 'task not found', resumeFromStep: 0, checkpoint: null, requiresConfirmation: false };
  }
  const r = canResume(taskId);
  const cp = getLatestCheckpoint(taskId);
  const resumeFromStep = cp ? cp.stepIndex + 1 : t.currentStep;
  // Require explicit confirmation for blocked/unknown/failed tasks
  const requiresConfirmation = t.status === 'blocked' || t.status === 'failed' || (t.error ? /unknown/i.test(t.error) : false);
  return {
    taskId,
    resumable: r.ok,
    reason: r.reason,
    resumeFromStep,
    checkpoint: cp,
    requiresConfirmation,
  };
}
