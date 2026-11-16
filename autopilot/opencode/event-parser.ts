import type { OpenCodeEvent } from './types';

export function parseEventObject(obj: any, raw: string): OpenCodeEvent {
  const sessionID =
    (typeof obj?.sessionID === 'string' && obj.sessionID) ||
    (typeof obj?.data?.sessionID === 'string' && obj.data.sessionID) ||
    (typeof obj?.part?.sessionID === 'string' && obj.part.sessionID) ||
    undefined;
  const timestamp = typeof obj?.timestamp === 'number' ? obj.timestamp : undefined;
  const type = typeof obj?.type === 'string' ? obj.type : 'unknown';
  return { type, sessionID, timestamp, raw, data: obj && typeof obj === 'object' ? obj : {} };
}

export function parseJsonlLine(line: string): OpenCodeEvent | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  try {
    const obj = JSON.parse(trimmed);
    return parseEventObject(obj, trimmed);
  } catch {
    return { type: 'malformed', raw: trimmed, data: { line: trimmed } };
  }
}

export class JsonlEventParser {
  private buffer = '';
  feed(chunk: string): OpenCodeEvent[] {
    this.buffer += chunk;
    const out: OpenCodeEvent[] = [];
    let idx: number;
    while ((idx = this.buffer.indexOf('\n')) >= 0) {
      const line = this.buffer.slice(0, idx);
      this.buffer = this.buffer.slice(idx + 1);
      const ev = parseJsonlLine(line);
      if (ev) out.push(ev);
    }
    return out;
  }
  flush(): OpenCodeEvent[] {
    const out: OpenCodeEvent[] = [];
    if (this.buffer.length > 0) {
      const ev = parseJsonlLine(this.buffer);
      if (ev) out.push(ev);
      this.buffer = '';
    }
    return out;
  }
  get pending(): string { return this.buffer; }
}
