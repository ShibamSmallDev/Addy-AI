import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'addy-taskjournal-test-'))
process.env.ADDY_DATA_DIR = TMP

import { initDatabase } from '../database/index'
import { applyTaskJournalMigrations, taskJournalVersion, TASK_JOURNAL_VERSION } from '../database/task-journal'
import { query, run } from '../database/index'
import { createTask, getTask, listTasks, updateTaskStatus, appendTaskEvent, listTaskEvents, upsertTaskStep, saveCheckpoint, getLatestCheckpoint, listCheckpoints, findInterruptedTasks, markInterruptedTasksBlocked, canResume, buildResumePlan, cleanupOldTasks, startResume, backupDatabaseFile } from '../database/task-journal'

test('task-journal: migrations create tables and record version', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  assert.equal(taskJournalVersion(), TASK_JOURNAL_VERSION)
  const tables = query("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('tasks','task_steps','task_events','schema_migrations','task_checkpoints')")
  assert.equal(tables.length, 5)
})

test('task-journal: idempotent migration', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  const v1 = taskJournalVersion()
  applyTaskJournalMigrations()
  const v2 = taskJournalVersion()
  assert.equal(v1, v2)
})

test('task-journal: insert and query task', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  run('INSERT INTO tasks (id, title, prompt, status, created_at, updated_at) VALUES (?,?,?,?,?,?)',
    ['t1', 'Test', 'do thing', 'queued', Date.now(), Date.now()])
  const rows = query('SELECT id, status FROM tasks WHERE id = ?', ['t1'])
  assert.equal(rows.length, 1)
  assert.equal(rows[0].id, 't1')
  assert.equal(rows[0].status, 'queued')
})

test('task-journal: create/get/list task', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  const t = createTask('t2', 'Title2', 'prompt2', 'high')
  assert.equal(t.id, 't2')
  assert.equal(t.status, 'queued')
  assert.equal(t.priority, 'high')
  const g = getTask('t2')
  assert.ok(g)
  assert.equal(g!.title, 'Title2')
  const all = listTasks()
  assert.ok(all.some((x) => x.id === 't2'))
})

test('task-journal: updateTaskStatus transitions', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  createTask('t3', 'T3', 'p3')
  updateTaskStatus('t3', 'running')
  let t = getTask('t3')!
  assert.equal(t.status, 'running')
  assert.ok(t.startedAt)
  updateTaskStatus('t3', 'completed', { result: 'done' })
  t = getTask('t3')!
  assert.equal(t.status, 'completed')
  assert.equal(t.result, 'done')
  assert.ok(t.finishedAt)
})

test('task-journal: append and list events', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  createTask('t4', 'T4', 'p4')
  appendTaskEvent('t4', 'started', { step: 0 })
  appendTaskEvent('t4', 'completed', { ok: true })
  const evs = listTaskEvents('t4')
  assert.equal(evs.length, 2)
  assert.equal(evs[0].type, 'started')
  assert.equal(evs[1].type, 'completed')
})

test('task-journal: upsert step', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  createTask('t5', 'T5', 'p5')
  upsertTaskStep('t5', 0, 'readFile', { path: 'a.txt' }, 'completed', { content: 'hi' })
  upsertTaskStep('t5', 0, 'readFile', { path: 'a.txt' }, 'completed', { content: 'hi' })
  const rows = query('SELECT * FROM task_steps WHERE task_id = ?', ['t5'])
  assert.equal(rows.length, 1)
})

test('task-journal: checkpoint save/getLatest/list', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  createTask('t6', 'T6', 'p6')
  const cp = saveCheckpoint({ taskId: 't6', stepIndex: 0, inputSummary: 'in', outputSummary: 'out', artifactRefs: ['a.txt'], verification: 'ok' })
  assert.ok(cp.id)
  const latest = getLatestCheckpoint('t6')
  assert.ok(latest)
  assert.equal(latest!.stepIndex, 0)
  assert.equal(latest!.outputSummary, 'out')
  const all = listCheckpoints('t6')
  assert.equal(all.length, 1)
})

test('task-journal: findInterruptedTasks and markInterruptedTasksBlocked', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  createTask('t7', 'T7', 'p7')
  updateTaskStatus('t7', 'running')
  const interrupted = findInterruptedTasks()
  assert.ok(interrupted.some((x) => x.id === 't7'))
  const n = markInterruptedTasksBlocked()
  assert.ok(n >= 1)
  const t = getTask('t7')!
  assert.equal(t.status, 'blocked')
  assert.match(t.error || '', /Interrupted/)
})

test('task-journal: buildResumePlan', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  createTask('r1', 'R1', 'p')
  updateTaskStatus('r1', 'running')
  saveCheckpoint({ taskId: 'r1', stepIndex: 2, outputSummary: 'step2 done' })
  const plan = buildResumePlan('r1')
  assert.equal(plan.resumable, true)
  assert.equal(plan.resumeFromStep, 3)
  assert.ok(plan.checkpoint)
  assert.equal(plan.requiresConfirmation, false)
  // completed task not resumable
  updateTaskStatus('r1', 'completed', { result: 'done' })
  assert.equal(buildResumePlan('r1').resumable, false)
  // unknown outcome requires confirmation and is not resumable
  createTask('r2', 'R2', 'p')
  updateTaskStatus('r2', 'running')
  updateTaskStatus('r2', 'blocked', { error: 'execution_unknown: x' })
  const p2 = buildResumePlan('r2')
  assert.equal(p2.resumable, false)
  assert.equal(p2.requiresConfirmation, true)
})

test('task-journal: crash recovery marks interrupted tasks blocked', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  createTask('c1', 'C1', 'p')
  updateTaskStatus('c1', 'running')
  createTask('c2', 'C2', 'p')
  updateTaskStatus('c2', 'running')
  updateTaskStatus('c2', 'completed', { result: 'ok' })
  const n = markInterruptedTasksBlocked()
  assert.ok(n >= 1)
  assert.equal(getTask('c1')!.status, 'blocked')
  assert.equal(getTask('c2')!.status, 'completed') // completed not touched
})
test('task-journal: cleanupOldTasks removes old finished tasks', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  createTask('old1', 'Old1', 'p')
  updateTaskStatus('old1', 'running')
  updateTaskStatus('old1', 'completed', { result: 'done' })
  // backdate finished_at
  run('UPDATE tasks SET finished_at = ? WHERE id = ?', [Date.now() - 100000, 'old1'])
  const n = cleanupOldTasks(1000)
  assert.ok(n >= 1)
  assert.equal(getTask('old1'), null)
})

test('task-journal: startResume requires confirmation for blocked', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  createTask('rs1', 'RS1', 'p')
  updateTaskStatus('rs1', 'running')
  updateTaskStatus('rs1', 'blocked', { error: 'failed' })
  const r1 = startResume('rs1', false)
  assert.equal(r1.started, false)
  assert.equal(r1.requiresConfirmation, true)
  const r2 = startResume('rs1', true)
  assert.equal(r2.started, true)
  assert.equal(getTask('rs1')!.status, 'running')
})

test('task-journal: startResume refuses unknown outcome', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  createTask('rs2', 'RS2', 'p')
  updateTaskStatus('rs2', 'running')
  updateTaskStatus('rs2', 'blocked', { error: 'execution_unknown: x' })
  const r = startResume('rs2', true)
  assert.equal(r.started, false)
  assert.equal(r.resumable, false)
})
test('task-journal: canResume rules', async () => {
  await initDatabase(TMP)
  applyTaskJournalMigrations()
  createTask('t8', 'T8', 'p8')
  assert.equal(canResume('t8').ok, true)
  updateTaskStatus('t8', 'completed', { result: 'done' })
  assert.equal(canResume('t8').ok, false)
  assert.match(canResume('t8').reason, /completed/)
  createTask('t9', 'T9', 'p9')
  updateTaskStatus('t9', 'running')
  updateTaskStatus('t9', 'cancelled', { cancelled: true })
  assert.equal(canResume('t9').ok, false)
  createTask('t10', 'T10', 'p10')
  updateTaskStatus('t10', 'running')
  updateTaskStatus('t10', 'blocked', { error: 'execution_unknown: x' })
  assert.equal(canResume('t10').ok, false)
  assert.match(canResume('t10').reason, /unknown/)
})