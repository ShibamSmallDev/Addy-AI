export type OpenCodeOutcome =
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'timed_out'
  | 'execution_unknown';

export interface OpenCodeEvent {
  type: string;
  sessionID?: string;
  timestamp?: number;
  raw: string;
  data: Record<string, unknown>;
}

export interface OpenCodeRunOptions {
  prompt: string;
  model: string; // e.g. opencode/beam-free
  cwd: string;
  timeoutMs: number;
  signal?: AbortSignal;
  /** injectable runner for tests; defaults to real spawn */
  runner?: OpenCodeRunner;
  /** session id to resume (optional) */
  sessionId?: string;
  /** called when a session id is first observed */
  onSessionId?: (id: string) => void;
}

export interface OpenCodeRunResult {
  outcome: OpenCodeOutcome;
  sessionId: string | null;
  exitCode: number | null;
  signal: string | null;
  timedOut: boolean;
  cancelled: boolean;
  providerError: { type: string; message: string } | null;
  eventCount: number;
  lastStepReason: string | null;
  stderr: string;
  events: OpenCodeEvent[];
  durationMs: number;
}

export interface OpenCodeRunner {
  run(opts: OpenCodeRunOptions & { onStdout: (chunk: string) => void; onStderr: (chunk: string) => void }): Promise<{ exitCode: number | null; signal: string | null; timedOut?: boolean; cancelled?: boolean }>;
}
