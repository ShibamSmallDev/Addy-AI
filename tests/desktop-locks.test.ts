import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DesktopLockManager } from '../execution/desktop-lock-service'

test('locks: mutual exclusion serializes two acquirers', async () => {
  const m = new DesktopLockManager()
  const order: string[] = []
  const r1 = await m.acquire('k')
  const p2 = (async () => {
    const r2 = await m.acquire('k', { timeoutMs: 1000 })
    order.push('second')
    r2()
  })()
  // release first after a tick
  await new Promise((r) => setTimeout(r, 20))
  order.push('first-release')
  r1()
  await p2
  assert.deepEqual(order, ['first-release', 'second'])
})

test('locks: timeout rejects when lock held too long', async () => {
  const m = new DesktopLockManager()
  const r1 = await m.acquire('k')
  await assert.rejects(() => m.acquire('k', { timeoutMs: 50 }), /timed out/)
  r1()
})

test('locks: cancellation while waiting rejects and releases cleanly', async () => {
  const m = new DesktopLockManager()
  const r1 = await m.acquire('k')
  const ctrl = new AbortController()
  const p = m.acquire('k', { timeoutMs: 1000, signal: ctrl.signal })
  ctrl.abort()
  await assert.rejects(p, /cancelled/)
  // lock still held by first; releasing lets next through
  r1()
  const r2 = await m.acquire('k', { timeoutMs: 1000 })
  r2()
})

test('locks: release happens even if fn throws (withLock)', async () => {
  const m = new DesktopLockManager()
  await assert.rejects(() => m.withLock('k', async () => { throw new Error('boom') }), /boom/)
  // lock should be free now
  const r = await m.acquire('k', { timeoutMs: 100 })
  r()
})

test('locks: independent keys do not block each other', async () => {
  const m = new DesktopLockManager()
  const r1 = await m.acquire('a')
  const r2 = await m.acquire('b', { timeoutMs: 50 })
  r2(); r1()
})

test('locks: status reports locked/waiting', async () => {
  const m = new DesktopLockManager()
  const r1 = await m.acquire('k')
  const p = m.acquire('k', { timeoutMs: 1000 })
  // give microtask a chance
  await new Promise((r) => setTimeout(r, 5))
  const s = m.status().find((x) => x.key === 'k')!
  assert.equal(s.locked, true)
  assert.equal(s.waiting, 1)
  r1()
  await p.then((rel) => rel()).catch(() => {})
})