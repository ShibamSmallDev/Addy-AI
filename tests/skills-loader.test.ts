import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const { loadSkillManifests } = await import('../skills/loader')

test('skills: all manifests load and validate', () => {
  const dir = path.join(process.cwd(), 'skills', 'manifests')
  const { loaded, errors } = loadSkillManifests(dir)
  assert.equal(errors.length, 0, JSON.stringify(errors))
  assert.ok(loaded.length >= 7)
  for (const s of loaded) {
    assert.ok(s.manifest.id)
    assert.ok(s.manifest.version)
  }
})