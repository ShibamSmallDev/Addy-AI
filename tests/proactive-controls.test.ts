import { test } from 'node:test'
import assert from 'node:assert/strict'

const { defaultProactiveConfig, isQuietHours, canSpeak, dismiss, pause, resume } = await import('../lib/proactive-controls')

test('proactive: quiet hours wrap midnight', () => {
  const cfg = defaultProactiveConfig()
  assert.equal(isQuietHours(cfg, 23), true)
  assert.equal(isQuietHours(cfg, 12), false)
})

test('proactive: canSpeak respects global pause', () => {
  const cfg = defaultProactiveConfig()
  cfg.quietHoursStart = 0
  cfg.quietHoursEnd = 0
  pause(cfg)
  const r = canSpeak(cfg, 'news', Date.now(), {})
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'global pause')
  resume(cfg)
  assert.equal(canSpeak(cfg, 'news', Date.now(), {}).ok, true)
})

test('proactive: cooldown blocks repeated speak', () => {
  const cfg = defaultProactiveConfig()
  cfg.quietHoursStart = 0
  cfg.quietHoursEnd = 0
  cfg.cooldowns['news'] = 10000
  const now = Date.now()
  const last = { news: now - 1000 }
  const r = canSpeak(cfg, 'news', now, last)
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'cooldown')
})

test('proactive: dismissed category blocked', () => {
  const cfg = defaultProactiveConfig()
  cfg.quietHoursStart = 0
  cfg.quietHoursEnd = 0
  dismiss(cfg, 'news')
  const r = canSpeak(cfg, 'news', Date.now(), {})
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'dismissed')
})

test('proactive: disabled blocks', () => {
  const cfg = defaultProactiveConfig()
  cfg.enabled = false
  const r = canSpeak(cfg, 'news', Date.now(), {})
  assert.equal(r.ok, false)
  assert.equal(r.reason, 'disabled')
})