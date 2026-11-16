import fs from 'node:fs';
import path from 'node:path';
import { SCHEMA_VERSION, type ControllerState, type BatchHistory, type AutopilotEvent, type TaskBacklog } from './types';

export function stateDir(root = process.cwd()): string {
  return process.env.AUTOPILOT_STATE_DIR || path.join(root, '.autopilot');
}

export function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(dir, 'locks'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'reports'), { recursive: true });
}

export function atomicWriteJson(filePath: string, value: unknown): void {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmp = filePath + '.tmp.' + process.pid;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', 'utf8');
  // fsync best-effort
  try {
    const fd = fs.openSync(tmp, 'r+');
    fs.fsyncSync(fd);
    fs.closeSync(fd);
  } catch {
    /* best-effort */
  }
  fs.renameSync(tmp, filePath);
}

export function readJson<T>(filePath: string): T | null {
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw) as T;
}

export function readJsonStrict<T>(filePath: string): T {
  if (!fs.existsSync(filePath)) throw new Error(`Missing state file: ${filePath}`);
  const raw = fs.readFileSync(filePath, 'utf8');
  try {
    return JSON.parse(raw) as T;
  } catch (e) {
    throw new Error(`Corrupted state file ${filePath}: ${(e as Error).message}`);
  }
}

// ---------- controller lock ----------
const LOCK_FILE = 'controller.lock';

export interface LockInfo { pid: number; startedAt: string; }

function lockPath(dir: string): string { return path.join(dir, 'locks', LOCK_FILE); }

function isPidAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function acquireLock(dir: string): () => void {
  ensureDir(dir);
  const lp = lockPath(dir);
  if (fs.existsSync(lp)) {
    let info: LockInfo | null = null;
    try { info = JSON.parse(fs.readFileSync(lp, 'utf8')) as LockInfo; } catch { info = null; }
    if (info && isPidAlive(info.pid)) {
      throw new Error(`Autopilot controller already running (pid ${info.pid})`);
    }
    // stale lock
    try { fs.unlinkSync(lp); } catch { /* ignore */ }
  }
  const info: LockInfo = { pid: process.pid, startedAt: new Date().toISOString() };
  // exclusive create; handle EEXIST race
  let fd: number;
  try {
    fd = fs.openSync(lp, 'wx');
  } catch (e: any) {
    if (e && e.code === 'EEXIST') {
      // re-check liveness
      let existing: LockInfo | null = null;
      try { existing = JSON.parse(fs.readFileSync(lp, 'utf8')) as LockInfo; } catch { existing = null; }
      if (existing && isPidAlive(existing.pid)) {
        throw new Error(`Autopilot controller already running (pid ${existing.pid})`);
      }
      // stale: remove and retry once
      try { fs.unlinkSync(lp); } catch { /* ignore */ }
      fd = fs.openSync(lp, 'wx');
    } else {
      throw e;
    }
  }
  fs.writeFileSync(fd, JSON.stringify(info, null, 2) + '\n', 'utf8');
  fs.closeSync(fd);

  let released = false;
  return () => {
    if (released) return;
    released = true;
    try { fs.unlinkSync(lp); } catch { /* ignore */ }
  };
}

// ---------- state ----------
const STATE_FILE = 'state.json';
const BACKLOG_FILE = 'backlog.json';
const BATCHES_FILE = 'batches.json';
const EVENTS_FILE = 'events.jsonl';

export function defaultState(): ControllerState {
  return {
    schemaVersion: SCHEMA_VERSION,
    status: 'idle',
    currentBatchId: null,
    startedAt: null,
    pid: null,
    updatedAt: new Date().toISOString(),
  };
}

export function loadState(dir: string): ControllerState {
  const p = path.join(dir, STATE_FILE);
  if (!fs.existsSync(p)) return defaultState();
  const v = readJsonStrict<ControllerState>(p);
  if (v.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`Incompatible state schema version ${v.schemaVersion} (expected ${SCHEMA_VERSION})`);
  }
  return v;
}

export function saveState(dir: string, state: ControllerState): void {
  ensureDir(dir);
  state.schemaVersion = SCHEMA_VERSION;
  state.updatedAt = new Date().toISOString();
  atomicWriteJson(path.join(dir, STATE_FILE), state);
}

export function loadBacklog(dir: string): TaskBacklog | null {
  const p = path.join(dir, BACKLOG_FILE);
  if (!fs.existsSync(p)) return null;
  const v = readJsonStrict<TaskBacklog>(p);
  if (v.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`Incompatible backlog schema version ${v.schemaVersion} (expected ${SCHEMA_VERSION})`);
  }
  return v;
}

export function saveBacklog(dir: string, backlog: TaskBacklog): void {
  ensureDir(dir);
  backlog.schemaVersion = SCHEMA_VERSION;
  atomicWriteJson(path.join(dir, BACKLOG_FILE), backlog);
}

export function loadBatches(dir: string): BatchHistory {
  const p = path.join(dir, BATCHES_FILE);
  if (!fs.existsSync(p)) return { schemaVersion: SCHEMA_VERSION, batches: [] };
  const v = readJsonStrict<BatchHistory>(p);
  if (v.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`Incompatible batches schema version ${v.schemaVersion} (expected ${SCHEMA_VERSION})`);
  }
  return v;
}

export function saveBatches(dir: string, b: BatchHistory): void {
  ensureDir(dir);
  b.schemaVersion = SCHEMA_VERSION;
  atomicWriteJson(path.join(dir, BATCHES_FILE), b);
}

export function appendEvent(dir: string, ev: AutopilotEvent): void {
  ensureDir(dir);
  const line = JSON.stringify(ev) + '\n';
  fs.appendFileSync(path.join(dir, EVENTS_FILE), line, 'utf8');
}

export function recover(dir: string): { recovered: boolean; message: string } {
  const state = loadState(dir);
  if (state.status === 'running' || state.status === 'recovering') {
    // Never assume completed: mark any in-progress batch blocked.
    const batches = loadBatches(dir);
    let changed = false;
    for (const b of batches.batches) {
      if (b.status === 'in_progress') {
        b.status = 'blocked';
        changed = true;
      }
    }
    if (changed) saveBatches(dir, batches);
    const backlog = loadBacklog(dir);
    if (backlog) {
      for (const t of backlog.tasks) {
        if (t.status === 'in_progress') t.status = 'blocked';
      }
      saveBacklog(dir, backlog);
    }
    state.status = 'blocked';
    state.currentBatchId = null;
    saveState(dir, state);
    appendEvent(dir, { ts: new Date().toISOString(), type: 'recovery', data: { message: 'Interrupted batch marked blocked; not assumed completed.' } });
    return { recovered: true, message: 'Interrupted state marked blocked (not completed).' };
  }
  return { recovered: false, message: 'No interrupted state to recover.' };
}
