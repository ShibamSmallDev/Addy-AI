import { spawn } from 'node:child_process';
import { JsonlEventParser, parseJsonlLine } from './event-parser';
import type { OpenCodeEvent, OpenCodeOutcome, OpenCodeRunOptions, OpenCodeRunResult, OpenCodeRunner } from './types';

export { JsonlEventParser, parseJsonlLine } from './event-parser';

const DEFAULT_MODEL = 'opencode/beam-free';

function realRunner(): OpenCodeRunner {
  return {
    async run(opts) {
      return new Promise((resolve) => {
        const args = ['run', '--model', opts.model || DEFAULT_MODEL, '--format', 'json'];
        if (opts.sessionId) args.push('--session', opts.sessionId);
        args.push(opts.prompt);
        const child = spawn('opencode', args, {
          cwd: opts.cwd,
          stdio: ['ignore', 'pipe', 'pipe'],
          shell: false,
        });
        let stderrBuf = '';
        child.stdout?.on('data', (d: Buffer) => { opts.onStdout(d.toString('utf8')); });
        child.stderr?.on('data', (d: Buffer) => { const s = d.toString('utf8'); stderrBuf += s; opts.onStderr(s); });

        let timedOut = false;
        let cancelled = false;
        let settled = false;
        const finish = (exitCode: number | null, signal: string | null) => {
          if (settled) return;
          settled = true;
          if (t) clearTimeout(t);
          resolve({ exitCode, signal, timedOut, cancelled });
        };

        const kill = () => { try { child.kill('SIGTERM'); } catch { /* ignore */ } };
        if (opts.signal) {
          if (opts.signal.aborted) { cancelled = true; kill(); }
          else opts.signal.addEventListener('abort', () => { cancelled = true; kill(); }, { once: true });
        }
        const t = opts.timeoutMs > 0 ? setTimeout(() => { timedOut = true; kill(); }, opts.timeoutMs) : null;

        child.on('error', (e) => { (opts as any).__spawnError = e; finish(null, null); });
        child.on('close', (code, sig) => { finish(code, sig ? String(sig) : null); });
      });
    },
  };
}

export async function exportSession(sessionId: string, cwd: string, timeoutMs = 15000): Promise<{ outcome: string | null; raw: string }> {
  return new Promise((resolve) => {
    const child = spawn('opencode', ['session', 'export', sessionId], { cwd, stdio: ['ignore', 'pipe', 'pipe'], shell: false });
    let out = '';
    child.stdout?.on('data', (d: Buffer) => { out += d.toString('utf8'); });
    const t = setTimeout(() => { try { child.kill('SIGTERM'); } catch {} resolve({ outcome: null, raw: out }); }, timeoutMs);
    child.on('close', () => {
      clearTimeout(t);
      let outcome: string | null = null;
      try {
        const j = JSON.parse(out);
        outcome = j?.info?.outcome ?? null;
      } catch { /* ignore */ }
      resolve({ outcome, raw: out });
    });
    child.on('error', () => { clearTimeout(t); resolve({ outcome: null, raw: out }); });
  });
}

export async function runOpenCode(opts: OpenCodeRunOptions): Promise<OpenCodeRunResult> {
  const started = Date.now();
  const runner = opts.runner || realRunner();
  const parser = new JsonlEventParser();
  const events: OpenCodeEvent[] = [];
  let sessionId: string | null = opts.sessionId || null;
  let providerError: { type: string; message: string } | null = null;
  let lastStepReason: string | null = null;
  let stderr = '';
  let timedOut = false;
  let cancelled = false;
  let spawnError: Error | null = null;

  const onStdout = (chunk: string) => {
    const evs = parser.feed(chunk);
    for (const ev of evs) {
      events.push(ev);
      if (ev.sessionID && !sessionId) {
        sessionId = ev.sessionID;
        opts.onSessionId?.(ev.sessionID);
      }
      if (ev.type === 'error') {
        const e = ev.data?.error as any;
        providerError = { type: e?.type || 'error', message: e?.message || ev.raw };
      }
      if (ev.type === 'step_finish') {
        const reason = (ev.data?.part as any)?.reason ?? (ev.data as any)?.reason;
        if (typeof reason === 'string') lastStepReason = reason;
      }
    }
  };
  const onStderr = (chunk: string) => { stderr += chunk; };

  let abortHandler: (() => void) | null = null;
  if (opts.signal) {
    if (opts.signal.aborted) cancelled = true;
  }

  let procResult: { exitCode: number | null; signal: string | null; timedOut?: boolean; cancelled?: boolean };
  try {
    procResult = await runner.run({ ...opts, onStdout, onStderr, timeoutMs: opts.timeoutMs });
  } catch (e) {
    spawnError = e as Error;
    procResult = { exitCode: null, signal: null, timedOut: false, cancelled: false };
  }

  if (procResult.timedOut) timedOut = true;
  if (procResult.cancelled) cancelled = true;
  if (opts.signal?.aborted) cancelled = true;
  const remaining = parser.flush();
  for (const ev of remaining) {
    events.push(ev);
    if (ev.sessionID && !sessionId) { sessionId = ev.sessionID; opts.onSessionId?.(ev.sessionID); }
    if (ev.type === 'error') {
      const e = ev.data?.error as any;
      providerError = { type: e?.type || 'error', message: e?.message || ev.raw };
    }
    if (ev.type === 'step_finish') {
      const reason = (ev.data?.part as any)?.reason ?? (ev.data as any)?.reason;
      if (typeof reason === 'string') lastStepReason = reason;
    }
  }

  if ((opts as any).__spawnError) spawnError = (opts as any).__spawnError;
  if (spawnError) {
    return { outcome: 'failed', sessionId, exitCode: null, signal: null, timedOut: false, cancelled: false, providerError: { type: 'spawn_error', message: (spawnError as Error).message }, eventCount: events.length, lastStepReason, stderr: stderr + '\n' + (spawnError as Error).message, events, durationMs: Date.now() - started };
  }

  // cancellation detection
  if (opts.signal?.aborted) cancelled = true;

  // session export reconciliation (if we have a sessionId)
  let exportOutcome: string | null = null;
  if (sessionId && !timedOut && !cancelled) {
    const ex = await exportSession(sessionId, opts.cwd);
    exportOutcome = ex.outcome;
  }

  // classify
  let outcome: OpenCodeOutcome;
  if (cancelled) outcome = 'cancelled';
  else if (timedOut) outcome = 'timed_out';
  else if (providerError) outcome = 'failed';
  else if (procResult.exitCode !== 0 && procResult.exitCode !== null) outcome = 'failed';
  else if (sessionId === null) outcome = 'execution_unknown';
  else if (exportOutcome === 'failed') outcome = 'execution_unknown'; // conflict
  else if (lastStepReason && lastStepReason !== 'stop' && lastStepReason !== 'tool-calls') outcome = 'execution_unknown';
  else outcome = 'succeeded';

  // conflict: events say success but export says failed -> unknown
  if (outcome === 'succeeded' && exportOutcome && exportOutcome !== 'success' && exportOutcome !== 'completed') {
    outcome = 'execution_unknown';
  }

  return {
    outcome,
    sessionId,
    exitCode: procResult.exitCode,
    signal: procResult.signal,
    timedOut,
    cancelled,
    providerError,
    eventCount: events.length,
    lastStepReason,
    stderr,
    events,
    durationMs: Date.now() - started,
  };
}
