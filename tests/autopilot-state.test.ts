import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'addy-autopilot-test-'))
process.env.AUTOPILOT_STATE_DIR = path.join(TMP, '.autopilot')

const stateMod = await import('../autopilot/state')
const tasksMod = await import('../autopilot/tasks')
const typesMod = await import('../autopilot/types')

const { stateDir, ensureDir, atomicWriteJson, readJsonStrict, acquireLock, loadState, saveState, loadBacklog, saveBacklog, loadBatches, saveBatches, appendEvent, recover } = stateMod
const { validateBacklog, selectBatch, assertBatchSize, MAX_BATCH_SIZE } = tasksMod
const { SCHEMA_VERSION } = typesMod

const DIR = stateDir()

test('autopilot: atomic write + read round trip', () => {
  ensureDir(DIR)
  atomicWriteJson(path.join(DIR, 'x.json'), { a: 1, b: 'two' })
  const raw = fs.readFileSync(path.join(DIR, 'x.json'), 'utf8')
  assert.match(raw, /"a": 1/)
  const parsed = JSON.parse(raw)
  assert.deepEqual(parsed, { a: 1, b: 'two' })
})

test('autopilot: corrupted state throws', () => {
  ensureDir(DIR)
  fs.writeFileSync(path.join(DIR, 'state.json'), '{ not json')
  assert.throws(() => readJsonStrict(path.join(DIR, 'state.json')), /Corrupted/)
})

test('autopilot: schema version validation', () => {
  ensureDir(DIR)
  fs.writeFileSync(path.join(DIR, 'state.json'), JSON.stringify({ schemaVersion: 999, status: 'idle', currentBatchId: null, startedAt: null, pid: null, updatedAt: 'x' }))
  assert.throws(() => loadState(DIR), /Incompatible state schema/)
})

test('autopilot: task dependency validation', () => {
  const backlog = { schemaVersion: SCHEMA_VERSION, tasks: [
    { id: 'a', title: 'A', status: 'not_started', dependencies: ['missing'] },
    { id: 'b', title: 'B', status: 'not_started', dependencies: ['b'] },
  ] } as any
  const errs = validateBacklog(backlog)
  assert.ok(errs.some((e: string) => /unknown dependency/.test(e)))
  assert.ok(errs.some((e: string) => /depends on itself/.test(e)))
})

test('autopilot: dependency cycle detection', () => {
  const backlog = { schemaVersion: SCHEMA_VERSION, tasks: [
    { id: 'a', title: 'A', status: 'not_started', dependencies: ['b'] },
    { id: 'b', title: 'B', status: 'not_started', dependencies: ['a'] },
  ] } as any
  const errs = validateBacklog(backlog)
  assert.ok(errs.some((e: string) => /cycle/.test(e)))
})

test('autopilot: max batch size enforced', () => {
  assert.throws(() => assertBatchSize(['t1','t2','t3','t4']), /exceeds maximum/)
  assert.throws(() => assertBatchSize([]), /at least one/)
  assert.doesNotThrow(() => assertBatchSize(['t1','t2','t3']))
})

test('autopilot: selectBatch respects max 3 and dependencies', () => {
  const backlog = { schemaVersion: SCHEMA_VERSION, tasks: [
    { id: 'a', title: 'A', status: 'verified', dependencies: [] },
    { id: 'b', title: 'B', status: 'not_started', dependencies: ['a'] },
    { id: 'c', title: 'C', status: 'not_started', dependencies: ['a'] },
    { id: 'd', title: 'D', status: 'not_started', dependencies: ['a'] },
    { id: 'e', title: 'E', status: 'not_started', dependencies: ['a'] },
  ] } as any
  const sel = selectBatch(backlog)
  assert.ok(sel.length <= 3)
  assert.equal(sel.length, 3)
})

test('autopilot: controller lock prevents concurrent instances', () => {
  ensureDir(DIR)
  const release = acquireLock(DIR)
  assert.throws(() => acquireLock(DIR), /already running/)
  release()
  // after release, re-acquire works
  const r2 = acquireLock(DIR)
  r2()
})

test('autopilot: stale lock detection', () => {
  ensureDir(DIR)
  const lp = path.join(DIR, 'locks', 'controller.lock')
  fs.writeFileSync(lp, JSON.stringify({ pid: 999999, startedAt: new Date().toISOString() }))
  // pid 999999 should not be alive -> stale, acquire succeeds
  const r = acquireLock(DIR)
  r()
})

test('autopilot: interrupted batch recovery marks blocked, not completed', () => {
  ensureDir(DIR)
  saveState(DIR, { schemaVersion: SCHEMA_VERSION, status: 'running', currentBatchId: 'b1', startedAt: new Date().toISOString(), pid: process.pid, updatedAt: new Date().toISOString() })
  saveBatches(DIR, { schemaVersion: SCHEMA_VERSION, batches: [{ id: 'b1', taskIds: ['t1'], createdAt: new Date().toISOString(), status: 'in_progress' }] })
  saveBacklog(DIR, { schemaVersion: SCHEMA_VERSION, tasks: [{ id: 't1', title: 'T1', status: 'in_progress', dependencies: [] }] })
  const r = recover(DIR)
  assert.equal(r.recovered, true)
  const st = loadState(DIR)
  assert.equal(st.status, 'blocked')
  const b = loadBatches(DIR)
  assert.equal(b.batches[0].status, 'blocked')
  const bl = loadBacklog(DIR)!
  assert.equal(bl.tasks[0].status, 'blocked')
})

test('autopilot: readJsonStrict consistent error on corrupt state', () => {
  const p = path.join(DIR, 'corrupt.json')
  fs.writeFileSync(p, '{ bad')
  assert.throws(() => readJsonStrict(p), /Corrupted state file/)
})

test('autopilot: inspect is read-only (no dir creation)', () => {
  const fresh = path.join(TMP, 'fresh-inspect-dir')
  // ensure not exists
  if (fs.existsSync(fresh)) fs.rmSync(fresh, { recursive: true, force: true })
  // stateDir respects AUTOPILOT_STATE_DIR env; temporarily override
  const prev = process.env.AUTOPILOT_STATE_DIR
  process.env.AUTOPILOT_STATE_DIR = fresh
  // loadState returns default without creating dir
  const st = loadState(fresh)
  assert.equal(st.status, 'idle')
  assert.equal(fs.existsSync(fresh), false, 'inspect/loadState must not create directories')
  process.env.AUTOPILOT_STATE_DIR = prev
})
test('autopilot: atomic write failure does not clobber existing file', () => {
  const p = path.join(DIR, 'atomic-target.json')
  fs.writeFileSync(p, JSON.stringify({ keep: true }))
  // force failure by making parent a file (mkdirSync throws)
  const bad = path.join(p, 'child.json')
  assert.throws(() => atomicWriteJson(bad, { x: 1 }))
  // original file untouched
  const raw = fs.readFileSync(p, 'utf8')
  assert.deepEqual(JSON.parse(raw), { keep: true })
})
test('autopilot: events append', () => {
  ensureDir(DIR)
  appendEvent(DIR, { ts: new Date().toISOString(), type: 'test_event', data: { x: 1 } })
  const raw = fs.readFileSync(path.join(DIR, 'events.jsonl'), 'utf8')
  assert.match(raw, /test_event/)
})