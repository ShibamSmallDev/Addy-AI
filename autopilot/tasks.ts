import { SCHEMA_VERSION, type TaskBacklog, type AutopilotTask, type TaskStatus } from './types';

export function validateBacklog(backlog: TaskBacklog): string[] {
  const errors: string[] = [];
  if (backlog.schemaVersion !== SCHEMA_VERSION) {
    errors.push(`schemaVersion ${backlog.schemaVersion} != ${SCHEMA_VERSION}`);
  }
  const ids = new Set(backlog.tasks.map((t) => t.id));
  for (const t of backlog.tasks) {
    if (!t.id) errors.push('task missing id');
    if (t.dependencies.includes(t.id)) errors.push(`task ${t.id} depends on itself`);
    for (const d of t.dependencies) {
      if (!ids.has(d)) errors.push(`task ${t.id} references unknown dependency ${d}`);
    }
  }
  // cycle detection
  const visited = new Set<string>();
  const stack = new Set<string>();
  const byId = new Map(backlog.tasks.map((t) => [t.id, t]));
  function dfs(id: string): boolean {
    if (stack.has(id)) return true;
    if (visited.has(id)) return false;
    visited.add(id);
    stack.add(id);
    const t = byId.get(id);
    if (t) for (const d of t.dependencies) if (dfs(d)) return true;
    stack.delete(id);
    return false;
  }
  for (const t of backlog.tasks) if (dfs(t.id)) { errors.push('dependency cycle detected'); break; }
  return errors;
}

export const MAX_BATCH_SIZE = 3;

export function selectBatch(backlog: TaskBacklog, max = MAX_BATCH_SIZE): AutopilotTask[] {
  const verified = new Set(backlog.tasks.filter((t) => t.status === 'verified' || t.status === 'implemented').map((t) => t.id));
  const selected: AutopilotTask[] = [];
  const picked = new Set<string>();
  // greedy: tasks whose deps are all satisfied, not_started, up to max
  const candidates = backlog.tasks.filter((t) => t.status === 'not_started');
  for (const t of candidates) {
    if (selected.length >= max) break;
    if (t.dependencies.every((d) => verified.has(d))) {
      selected.push(t);
      picked.add(t.id);
    }
  }
  if (selected.length > max) throw new Error(`Batch size ${selected.length} exceeds max ${max}`);
  return selected;
}

export function assertBatchSize(taskIds: string[]): void {
  if (taskIds.length > MAX_BATCH_SIZE) {
    throw new Error(`Batch size ${taskIds.length} exceeds maximum ${MAX_BATCH_SIZE}`);
  }
  if (taskIds.length === 0) throw new Error('Batch must contain at least one task');
}
