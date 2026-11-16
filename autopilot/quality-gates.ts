import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export interface GateResult {
  id: string;
  command: string;
  args: string[];
  cwd: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  exitCode: number | null;
  signal: string | null;
  status: 'PASS' | 'FAIL' | 'SKIPPED' | 'UNKNOWN';
  stdoutPath?: string;
  stderrPath?: string;
  stdoutPreview?: string;
  stderrPreview?: string;
}

export interface GateSpec { id: string; command: string; args: string[]; }

export const DEFAULT_GATES: GateSpec[] = [
  { id: 'lint', command: 'npm', args: ['run', 'lint'] },
  { id: 'test', command: 'npm', args: ['test'] },
  { id: 'build', command: 'npm', args: ['run', 'build'] },
];

export const PYTHON_GATES: GateSpec[] = [
  { id: 'py_compile', command: 'python', args: ['-m', 'py_compile', 'desktop_agent/main.py', 'desktop_agent/operations.py'] },
  { id: 'py_import', command: 'python', args: ['-c', 'import desktop_agent.main'] },
];

function bound(s: string, n = 2000): string {
  return s.length > n ? s.slice(0, n) + '\n...[truncated]' : s;
}

export function runGate(spec: GateSpec, cwd: string, timeoutMs = 300000, reportsDir?: string): GateResult {
  const started = new Date().toISOString();
  const t0 = Date.now();
  let exitCode: number | null = null;
  let signal: string | null = null;
  let stdout = '';
  let stderr = '';
  let status: GateResult['status'] = 'UNKNOWN';
  try {
    stdout = execFileSync(spec.command, spec.args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: timeoutMs }) as unknown as string;
    exitCode = 0;
    status = 'PASS';
  } catch (e: any) {
    exitCode = typeof e?.status === 'number' ? e.status : null;
    signal = e?.signal ? String(e.signal) : null;
    stdout = e?.stdout ? String(e.stdout) : '';
    stderr = e?.stderr ? String(e.stderr) : (e?.message || String(e));
    status = 'FAIL';
  }
  const finished = new Date().toISOString();
  const durationMs = Date.now() - t0;

  let stdoutPath: string | undefined;
  let stderrPath: string | undefined;
  if (reportsDir) {
    fs.mkdirSync(reportsDir, { recursive: true });
    stdoutPath = path.join(reportsDir, `${spec.id}.stdout.log`);
    stderrPath = path.join(reportsDir, `${spec.id}.stderr.log`);
    fs.writeFileSync(stdoutPath, stdout, 'utf8');
    fs.writeFileSync(stderrPath, stderr, 'utf8');
  }

  return {
    id: spec.id,
    command: spec.command,
    args: spec.args,
    cwd,
    startedAt: started,
    finishedAt: finished,
    durationMs,
    exitCode,
    signal,
    status,
    stdoutPath,
    stderrPath,
    stdoutPreview: bound(stdout),
    stderrPreview: bound(stderr),
  };
}

export function runGates(specs: GateSpec[], cwd: string, timeoutMs = 300000, reportsDir?: string): GateResult[] {
  return specs.map((s) => runGate(s, cwd, timeoutMs, reportsDir));
}

export function allPassed(results: GateResult[]): boolean {
  return results.length > 0 && results.every((r) => r.status === 'PASS');
}
