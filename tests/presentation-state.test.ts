import { test } from 'node:test'
import assert from 'node:assert/strict'

const { PresentationStateMachine } = await import('../lib/presentation-state')

test('presentation: transition updates state', () => {
  const sm = new PresentationStateMachine()
  assert.equal(sm.state, 'idle')
  assert.equal(sm.transition('thinking'), true)
  assert.equal(sm.state, 'thinking')
})

test('presentation: stale event after end is ignored', () => {
  const sm = new PresentationStateMachine()
  sm.transition('success')
  assert.equal(sm.isEnded(), true)
  assert.equal(sm.transition('idle'), false)
  assert.equal(sm.state, 'success')
})

test('presentation: force overrides', () => {
  const sm = new PresentationStateMachine()
  sm.transition('success')
  assert.equal(sm.transition('idle', { force: true }), true)
  assert.equal(sm.state, 'idle')
})

test('presentation: reset clears ended', () => {
  const sm = new PresentationStateMachine()
  sm.transition('error')
  sm.reset()
  assert.equal(sm.isEnded(), false)
  assert.equal(sm.state, 'idle')
})

test('presentation: listener receives event', () => {
  const sm = new PresentationStateMachine()
  let got: string | null = null
  sm.on((e) => { got = e.state })
  sm.transition('listening')
  assert.equal(got, 'listening')
})