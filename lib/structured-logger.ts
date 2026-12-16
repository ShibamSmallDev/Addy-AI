import fs from 'node:fs';

// Structured logging utility (Phase 5). Lightweight, no dependencies.
// Usage: const log = createLogger('component', { taskId, correlationId }); log.info('msg', { extra });

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogContext {
  component?: string;
  taskId?: string;
  correlationId?: string;
  [key: string]: unknown;
}

export interface LogEntry {
  ts: string;
  level: LogLevel;
  component: string;
  message: string;
  taskId?: string;
  correlationId?: string;
  data?: Record<string, unknown>;
}

const LEVELS: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };
let minLevel: LogLevel = (process.env.LOG_LEVEL as LogLevel) || 'info';

const LOG_FILE = process.env.LOG_FILE || '';
const LOG_MAX_BYTES = parseInt(process.env.LOG_MAX_BYTES || '5242880', 10);
const LOG_MAX_FILES = 3;

export function setMinLogLevel(level: LogLevel): void { minLevel = level; }

function redact(value: unknown): unknown {
  if (typeof value === 'string') {
    return value.replace(/(api[_-]?key|token|password|secret)\s*[:=]\s*\S+/gi, '$1=[REDACTED]');
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (/key|token|password|secret/i.test(k)) out[k] = '[REDACTED]';
      else out[k] = redact(v);
    }
    return out;
  }
  return value;
}

function rotateIfNeeded(filePath: string): void {
  try {
    if (!fs.existsSync(filePath)) return;
    const stat = fs.statSync(filePath);
    if (stat.size < LOG_MAX_BYTES) return;
    for (let i = LOG_MAX_FILES - 1; i >= 1; i--) {
      const src = i === 1 ? filePath : `${filePath}.${i - 1}`;
      const dst = `${filePath}.${i}`;
      if (fs.existsSync(src)) {
        try { fs.renameSync(src, dst); } catch { /* ignore */ }
      }
    }
    try { fs.renameSync(filePath, `${filePath}.1`); } catch { /* ignore */ }
  } catch { /* best-effort */ }
}

function writeToFile(line: string): void {
  if (!LOG_FILE) return;
  try {
    rotateIfNeeded(LOG_FILE);
    fs.appendFileSync(LOG_FILE, line + '\n', 'utf8');
  } catch { /* best-effort */ }
}

export function createLogger(component: string, baseContext: LogContext = {}) {
  const emit = (level: LogLevel, message: string, data?: Record<string, unknown>) => {
    if (LEVELS[level] < LEVELS[minLevel]) return;
    const entry: LogEntry = {
      ts: new Date().toISOString(),
      level,
      component: baseContext.component || component,
      message,
      taskId: baseContext.taskId,
      correlationId: baseContext.correlationId,
      data: data ? (redact(data) as Record<string, unknown>) : undefined,
    };
    const line = JSON.stringify(entry);
    if (level === 'error' || level === 'warn') console.error(line);
    else console.log(line);
    writeToFile(line);
  };
  return {
    debug: (m: string, d?: Record<string, unknown>) => emit('debug', m, d),
    info: (m: string, d?: Record<string, unknown>) => emit('info', m, d),
    warn: (m: string, d?: Record<string, unknown>) => emit('warn', m, d),
    error: (m: string, d?: Record<string, unknown>) => emit('error', m, d),
    child: (ctx: LogContext) => createLogger(component, { ...baseContext, ...ctx }),
  };
}