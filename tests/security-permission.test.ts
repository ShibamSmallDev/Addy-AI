import { test } from 'node:test'
import assert from 'node:assert/strict'

const { DefaultPermissionService } = await import('../execution/permission-service')
const { desktopPermissionFor } = await import('../tools/desktop-permission')

test('security: path traversal in readFile is denied', async () => {
  const svc = new DefaultPermissionService(['C:\\workspace'])
  const perm = desktopPermissionFor('readFile', { path: 'C:\\workspace\\..\\..\\secret.txt' })!
  const r = await svc.checkPermission({ category: perm.category, operation: perm.operation, resource: perm.resource, details: {} })
  assert.equal(r.decision, 'DENY')
})

test('security: unknown tool fails closed in desktopPermissionFor', () => {
  assert.equal(desktopPermissionFor('notATool', {}), null)
})

test('security: SYSTEM_CHANGE always denied', async () => {
  const svc = new DefaultPermissionService([])
  const r = await svc.checkPermission({ category: 'SYSTEM_CHANGE', operation: 'shutdown', resource: 'system', details: {} })
  assert.equal(r.decision, 'DENY')
})

test('security: grant for one target does not cover another', async () => {
  const svc = new DefaultPermissionService(['C:\\workspace'])
  const a = desktopPermissionFor('createFile', { path: 'C:\\workspace\\a.txt' })!
  const b = desktopPermissionFor('createFile', { path: 'C:\\workspace\\b.txt' })!
  svc.grantApproval({ category: a.category, operation: a.operation, resource: a.resource, details: {} }, 'session')
  const ra = await svc.checkPermission({ category: a.category, operation: a.operation, resource: a.resource, details: {} })
  const rb = await svc.checkPermission({ category: b.category, operation: b.operation, resource: b.resource, details: {} })
  assert.equal(ra.decision, 'ALLOW')
  assert.equal(rb.decision, 'ASK')
})

test('security: terminal blocked commands denied', async () => {
  const svc = new DefaultPermissionService([])
  const r = await svc.checkPermission({ category: 'TERMINAL_EXECUTE', operation: 'rm -rf C:\\', resource: 'terminal', details: {} })
  assert.equal(r.decision, 'DENY')
})

test('security: audit log records decisions', async () => {
  const svc = new DefaultPermissionService(['C:\\workspace'])
  await svc.checkPermission({ category: 'FILE_READ', operation: 'read', resource: 'C:\\workspace\\x.txt', details: {} })
  const log = svc.getAuditLog()
  assert.ok(log.length >= 1)
  assert.equal(log[log.length - 1].decision, 'ALLOW')
})