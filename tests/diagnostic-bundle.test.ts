import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const { buildDiagnosticBundle } = await import('../lib/diagnostic-bundle')

test('diagnostic-bundle: builds bundle.json', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'diag-'))
  const outDir = path.join(tmp, 'out')
  const bundle = buildDiagnosticBundle(process.cwd(), outDir)
  assert.ok(bundle.generatedAt)
  assert.equal(bundle.redacted, true)
  assert.ok(fs.existsSync(path.join(outDir, 'bundle.json')))
})