// Autopilot (A-0/A-1): versioned schemas. Keep in sync with AUTOPILOT.md.
export const SCHEMA_VERSION = 1;

export type TaskStatus = 'not_started' | 'in_progress' | 'blocked' | 'implemented' | 'verified';

export interface AutopilotTask {
  id: string;
  title: string;
  status: TaskStatus;
  dependencies: string[];
  files?: string[];
  tests?: string[];
  notes?: string;
}

export interface TaskBacklog {
  schemaVersion: number;
  tasks: AutopilotTask[];
}

export type ControllerStatus = 'idle' | 'running' | 'blocked' | 'recovering';

export interface ControllerState {
  schemaVersion: number;
  status: ControllerStatus;
  currentBatchId: string | null;
  startedAt: string | null;
  pid: number | null;
  updatedAt: string;
}

export type BatchStatus = 'planned' | 'in_progress' | 'completed' | 'blocked' | 'aborted';

export interface BatchRecord {
  id: string;
  taskIds: string[];
  createdAt: string;
  status: BatchStatus;
  completedAt?: string;
}

export interface BatchHistory {
  schemaVersion: number;
  batches: BatchRecord[];
}

export interface AutopilotEvent {
  ts: string;
  type: string;
  taskId?: string;
  batchId?: string;
  data?: Record<string, unknown>;
}

export interface BaselineReport {
  schemaVersion: number;
  generatedAt: string;
  repository: { root: string; branch: string; head: string };
  workingTree: { modified: string[]; untracked: string[] };
  versions: { node: string; npm: string; python: string; opencode: string };
  model: { coding: string };
  scripts: Record<string, string>;
  verificationCommands: string[];
  documents: string[];
}
