import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'addy-gates-test-'))
process.env.AUTOPILOT_STATE_DIR = path.join(TMP, '.autopilot')

const qg = await import('../autopilot/quality-gates')
const { runGate, allPassed } = qg

test('autopilot gates: runGate captures exit code and status', () => {
  const r = runGate({ id: 'echo', command: 'node', args: ['-e', 'process.exit(0)'] }, process.cwd(), 10000)
  assert.equal(r.status, 'PASS')
  assert.equal(r.exitCode, 0)
})

test('autopilot gates: failing command -> FAIL', () => {
  const r = runGate({ id: 'fail', command: 'node', args: ['--definitely-not-a-flag'] }, process.cwd(), 10000)
  assert.equal(r.status, 'FAIL')
})

test('autopilot gates: allPassed requires all pass', () => {
  const a = { status: 'PASS' } as any
  const b = { status: 'FAIL' } as any
  assert.equal(allPassed([a, b]), false)
  assert.equal(allPassed([a]), true)
  assert.equal(allPassed([]), false)
})