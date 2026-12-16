import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'addy-snapshot-test-'))
process.env.ADDY_DATA_DIR = TMP

const { createProjectSnapshot, loadProjectSnapshot, continueProject } = await import('../memory/project-snapshot')

test('project-snapshot: create and load', () => {
  const snap = createProjectSnapshot({
    projectPath: 'C:\\proj',
    purpose: 'test project',
    architecture: 'simple',
    importantFiles: ['a.ts'],
    decisions: ['use ts'],
    milestones: ['m1'],
    blockers: [],
    openIssues: ['issue1'],
    nextActions: ['do next'],
  })
  assert.equal(snap.purpose, 'test project')
  const loaded = loadProjectSnapshot('C:\\proj')
  assert.ok(loaded)
  assert.deepEqual(loaded!.importantFiles, ['a.ts'])
})

test('project-snapshot: continueProject proposes next action', () => {
  createProjectSnapshot({
    projectPath: 'C:\\proj2',
    purpose: 'p', architecture: 'a', importantFiles: [], decisions: [], milestones: [], blockers: [], openIssues: [], nextActions: ['step A'],
  })
  const r = continueProject('C:\\proj2')
  assert.ok(r.snapshot)
  assert.equal(r.proposedNextAction, 'step A')
})

test('project-snapshot: missing snapshot returns null', () => {
  const r = continueProject('C:\\nope')
  assert.equal(r.snapshot, null)
  assert.match(r.proposedNextAction, /No snapshot/)
})