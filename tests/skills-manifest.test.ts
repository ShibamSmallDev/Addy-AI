import { test } from 'node:test'
import assert from 'node:assert/strict'

const manifestMod = await import('../skills/manifest')
const registryMod = await import('../skills/registry')
const { validateManifest } = manifestMod
const { createSkillRegistry } = registryMod

const validManifest = {
  id: 'test-skill',
  version: '1.0.0',
  name: 'Test',
  description: 'desc',
  instructions: 'do stuff',
  requiredTools: ['readFile'],
  requiredPermissions: ['FILE_READ'],
}

test('skills: valid manifest passes', () => {
  const r = validateManifest(validManifest)
  assert.equal(r.ok, true)
  assert.deepEqual(r.errors, [])
})

test('skills: invalid manifest fails', () => {
  const r = validateManifest({ ...validManifest, id: 'BadId', version: '1.0' })
  assert.equal(r.ok, false)
  assert.ok(r.errors.length > 0)
})

test('skills: registry registers valid skill', () => {
  const reg = createSkillRegistry(new Set(['readFile']))
  const r = reg.register(validManifest as any)
  assert.equal(r.ok, true)
  assert.ok(reg.get('test-skill'))
  assert.equal(reg.list().length, 1)
})

test('skills: registry rejects undeclared tool', () => {
  const reg = createSkillRegistry(new Set(['readFile']))
  const m = { ...validManifest, requiredTools: ['deleteFile'] }
  const r = reg.register(m as any)
  assert.equal(r.ok, false)
})

test('skills: validateInvocation enforces declared tools', () => {
  const reg = createSkillRegistry(new Set(['readFile']))
  reg.register(validManifest as any)
  assert.equal(reg.validateInvocation('test-skill', 'readFile').ok, true)
  assert.equal(reg.validateInvocation('test-skill', 'deleteFile').ok, false)
  assert.equal(reg.validateInvocation('unknown', 'readFile').ok, false)
})

test('skills: enable/disable', () => {
  const reg = createSkillRegistry(new Set(['readFile']))
  reg.register(validManifest as any)
  reg.disable('test-skill')
  assert.equal(reg.isEnabled('test-skill'), false)
  assert.equal(reg.validateInvocation('test-skill', 'readFile').ok, false)
  reg.enable('test-skill')
  assert.equal(reg.isEnabled('test-skill'), true)
})