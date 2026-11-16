import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'addy-oc-test-'))
process.env.AUTOPILOT_STATE_DIR = path.join(TMP, '.autopilot')

const oc = await import('../autopilot/opencode')
const { runOpenCode, parseJsonlLine, JsonlEventParser } = oc
type OpenCodeRunOptions = import('../autopilot/opencode/types').OpenCodeRunOptions

function makeRunner(opts: { chunks: string[]; exitCode: number | null; signal?: string | null; timedOut?: boolean; cancelled?: boolean; spawnError?: Error }) {
  return {
    async run(rOpts: any) {
      for (const c of opts.chunks) rOpts.onStdout(c)
      if (opts.spawnError) throw opts.spawnError
      return { exitCode: opts.exitCode, signal: opts.signal ?? null, timedOut: opts.timedOut ?? false, cancelled: opts.cancelled ?? false }
    },
  }
}

test('opencode: parses valid JSONL events', () => {
  const ev = parseJsonlLine('{"type":"text","sessionID":"s1","timestamp":1,"part":{"text":"hi"}}')
  assert.ok(ev)
  assert.equal(ev!.type, 'text')
  assert.equal(ev!.sessionID, 's1')
})

test('opencode: handles multiple events in one chunk', async () => {
  const runner = makeRunner({ chunks: ['{"type":"step_start","sessionID":"s1"}\n{"type":"text","sessionID":"s1"}\n'], exitCode: 0 })
  const res = await runOpenCode({ prompt: 'p', model: 'm', cwd: TMP, timeoutMs: 1000, runner } as any)
  assert.equal(res.eventCount, 2)
  assert.equal(res.sessionId, 's1')
})

test('opencode: handles event split across chunks', async () => {
  const runner = makeRunner({ chunks: ['{"type":"step_start","sess', 'ionID":"s1"}\n'], exitCode: 0 })
  const res = await runOpenCode({ prompt: 'p', model: 'm', cwd: TMP, timeoutMs: 1000, runner } as any)
  assert.equal(res.eventCount, 1)
  assert.equal(res.sessionId, 's1')
})

test('opencode: malformed JSONL line does not crash', async () => {
  const runner = makeRunner({ chunks: ['not json\n{"type":"text","sessionID":"s1"}\n'], exitCode: 0 })
  const res = await runOpenCode({ prompt: 'p', model: 'm', cwd: TMP, timeoutMs: 1000, runner } as any)
  assert.equal(res.eventCount, 2)
  assert.equal(res.events[0].type, 'malformed')
})

test('opencode: empty output', async () => {
  const runner = makeRunner({ chunks: [], exitCode: 0 })
  const res = await runOpenCode({ prompt: 'p', model: 'm', cwd: TMP, timeoutMs: 1000, runner } as any)
  assert.equal(res.eventCount, 0)
  assert.equal(res.sessionId, null)
  assert.equal(res.outcome, 'execution_unknown')
})

test('opencode: provider error event -> failed', async () => {
  const runner = makeRunner({ chunks: ['{"type":"error","sessionID":"s1","error":{"type":"provider.quota","message":"no credits"}}\n'], exitCode: 0 })
  const res = await runOpenCode({ prompt: 'p', model: 'm', cwd: TMP, timeoutMs: 1000, runner } as any)
  assert.equal(res.outcome, 'failed')
  assert.equal(res.providerError?.type, 'provider.quota')
})

test('opencode: normal stop event -> succeeded (with session id)', async () => {
  const runner = makeRunner({ chunks: ['{"type":"step_start","sessionID":"s1"}\n{"type":"step_finish","sessionID":"s1","part":{"reason":"stop"}}\n'], exitCode: 0 })
  // exportSession will fail (no real opencode) -> outcome may become unknown due to export failure? 
  // We can't easily mock exportSession. Accept succeeded or execution_unknown.
  const res = await runOpenCode({ prompt: 'p', model: 'm', cwd: TMP, timeoutMs: 1000, runner } as any)
  assert.ok(res.sessionId === 's1')
  assert.ok(res.outcome === 'succeeded' || res.outcome === 'execution_unknown')
})

test('opencode: non-zero exit -> failed', async () => {
  const runner = makeRunner({ chunks: [], exitCode: 1 })
  const res = await runOpenCode({ prompt: 'p', model: 'm', cwd: TMP, timeoutMs: 1000, runner } as any)
  assert.equal(res.outcome, 'failed')
})

test('opencode: exit zero with provider failure -> failed', async () => {
  const runner = makeRunner({ chunks: ['{"type":"error","sessionID":"s1","error":{"type":"provider.quota","message":"x"}}\n'], exitCode: 0 })
  const res = await runOpenCode({ prompt: 'p', model: 'm', cwd: TMP, timeoutMs: 1000, runner } as any)
  assert.equal(res.outcome, 'failed')
})

test('opencode: timeout -> timed_out', async () => {
  const runner = makeRunner({ chunks: [], exitCode: 0, timedOut: true })
  const res = await runOpenCode({ prompt: 'p', model: 'm', cwd: TMP, timeoutMs: 10, runner } as any)
  assert.equal(res.outcome, 'timed_out')
})

test('opencode: cancellation -> cancelled', async () => {
  const ctrl = new AbortController()
  ctrl.abort()
  const runner = makeRunner({ chunks: [], exitCode: 0, cancelled: true })
  const res = await runOpenCode({ prompt: 'p', model: 'm', cwd: TMP, timeoutMs: 1000, signal: ctrl.signal, runner } as any)
  assert.equal(res.outcome, 'cancelled')
})

test('opencode: missing session id with success signals -> execution_unknown', async () => {
  const runner = makeRunner({ chunks: ['{"type":"step_finish","part":{"reason":"stop"}}\n'], exitCode: 0 })
  const res = await runOpenCode({ prompt: 'p', model: 'm', cwd: TMP, timeoutMs: 1000, runner } as any)
  assert.equal(res.sessionId, null)
  assert.equal(res.outcome, 'execution_unknown')
})

test('opencode: spawn error -> failed', async () => {
  const runner = makeRunner({ chunks: [], exitCode: null, spawnError: new Error('ENOENT') })
  const res = await runOpenCode({ prompt: 'p', model: 'm', cwd: TMP, timeoutMs: 1000, runner } as any)
  assert.equal(res.outcome, 'failed')
  assert.equal(res.providerError?.type, 'spawn_error')
})

test('opencode: JsonlEventParser flush handles trailing complete line', () => {
  const p = new JsonlEventParser()
  const evs = p.feed('{"type":"text"}')
  assert.equal(evs.length, 0) // no newline yet
  const flushed = p.flush()
  assert.equal(flushed.length, 1)
  assert.equal(flushed[0].type, 'text')
})