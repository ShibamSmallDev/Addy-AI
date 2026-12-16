import { test } from 'node:test'
import assert from 'node:assert/strict'

const { gatherEvidence, classifyCompletion, verify } = await import('../lib/verification')

test('verification: all steps succeed -> completed', () => {
  const steps = [{ tool: 'a', args: {} }, { tool: 'b', args: {} }]
  const results = [{ success: true, data: 1 }, { success: true, data: 2 }]
  const v = verify('goal', steps, results)
  assert.equal(v.status, 'completed')
  assert.equal(v.evidence.completedSteps, 2)
})

test('verification: all fail -> failed', () => {
  const steps = [{ tool: 'a', args: {} }]
  const results = [{ success: false, error: 'boom' }]
  const v = verify('goal', steps, results)
  assert.equal(v.status, 'failed')
})

test('verification: mixed -> partial', () => {
  const steps = [{ tool: 'a', args: {} }, { tool: 'b', args: {} }]
  const results = [{ success: true, data: 1 }, { success: false, error: 'x' }]
  const v = verify('goal', steps, results)
  assert.equal(v.status, 'partial')
})

test('verification: no steps -> uncertain', () => {
  const v = verify('goal', [], [])
  assert.equal(v.status, 'uncertain')
})

test('verification: classifyCompletion empty -> uncertain', () => {
  assert.equal(classifyCompletion({ goal: 'g', totalSteps: 0, completedSteps: 0, failedSteps: 0, stepEvidence: [], missingDeliverables: [] }), 'uncertain')
})