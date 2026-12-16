import { test } from 'node:test'
import assert from 'node:assert/strict'

const { createLogger, setMinLogLevel } = await import('../lib/structured-logger')

test('logger: emits structured JSON with redaction', () => {
  setMinLogLevel('debug')
  const log = createLogger('testcomp', { taskId: 't1', correlationId: 'c1' })
  // capture console.log
  const orig = console.log
  let captured = ''
  console.log = (m: string) => { captured = m }
  log.info('hello', { apiKey: 'secret123', foo: 'bar' })
  console.log = orig
  const entry = JSON.parse(captured)
  assert.equal(entry.level, 'info')
  assert.equal(entry.component, 'testcomp')
  assert.equal(entry.taskId, 't1')
  assert.equal(entry.correlationId, 'c1')
  assert.equal(entry.data.apiKey, '[REDACTED]')
  assert.equal(entry.data.foo, 'bar')
})

test('logger: min level filters', () => {
  setMinLogLevel('error')
  const log = createLogger('x')
  const orig = console.log
  let called = false
  console.log = () => { called = true }
  log.info('should be filtered')
  console.log = orig
  assert.equal(called, false)
  setMinLogLevel('info')
})