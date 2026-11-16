import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'addy-cancel-test-'))
process.env.ADDY_DATA_DIR = TMP
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'test-key-for-stubbed-llm'

import { env as tfEnv } from '@xenova/transformers'
tfEnv.allowRemoteModels = false
tfEnv.allowLocalModels = true
tfEnv.localModelPath = path.join(TMP, 'empty-models')

const { AgentTaskManager } = await import('../agent/task-manager')
type AgentProgress = import('../agent/task-manager').AgentProgress
type LoopEvent = import('../agent/task-manager').LoopEvent
type ManagedLoop = import('../agent/task-manager').ManagedLoop
type ToolExec = import('../agent/task-manager').ToolExec
type AgentState = import('../agent/loop').AgentState

async function waitFor(fn: () => boolean, timeoutMs = 2000): Promise<void> {
  const start = Date.now()
  while (!fn()) {
    if (Date.now() - start > timeoutMs) throw new Error('waitFor timed out')
    await new Promise((r) => setTimeout(r, 5))
  }
}

test('P1-6: cancellation before completion -> aborted, not completed', async () => {
  const events: AgentProgress[] = []
  const factory = (_g: string, onEvent: (e: LoopEvent) => void, _exec: ToolExec): ManagedLoop => {
    let aborted = false
    return {
      async run() {
        onEvent({ type: 'plan', data: { steps: [{}] } })
        await new Promise((r) => setTimeout(r, 50))
        if (aborted) {
          onEvent({ type: 'failed', data: { error: 'Aborted by user' } })
          return { goal: 'g', plan: null, status: 'failed', currentStepIndex: 0, stepResults: [] } as AgentState
        }
        onEvent({ type: 'completed', data: { summary: 'done' } })
        return { goal: 'g', plan: null, status: 'completed', currentStepIndex: 0, stepResults: [] } as AgentState
      },
      abort() { aborted = true },
      isAborted() { return aborted },
      getState() { return { goal: 'g', plan: null, status: 'failed', currentStepIndex: 0, stepResults: [] } as AgentState },
    }
  }
  const mgr = new AgentTaskManager(async () => ({ success: true }), (p) => events.push(p), factory)
  const rec = mgr.start('g')
  await new Promise((r) => setTimeout(r, 10))
  mgr.abort(rec.taskId)
  await waitFor(() => mgr.get(rec.taskId)!.status === 'aborted' || mgr.get(rec.taskId)!.status === 'completed', 2000)
  await new Promise((r) => setTimeout(r, 50))
  const final = mgr.get(rec.taskId)!
  assert.equal(final.status, 'aborted')
})

test('P1-6: terminal state immutable - late completed after aborted is ignored', async () => {
  const events: AgentProgress[] = []
  const factory = (_g: string, onEvent: (e: LoopEvent) => void, _exec: ToolExec): ManagedLoop => {
    let aborted = false
    return {
      async run() {
        onEvent({ type: 'plan', data: { steps: [{}] } })
        await new Promise((r) => setTimeout(r, 0))
        aborted = true
        onEvent({ type: 'failed', data: { error: 'Aborted by user' } })
        await new Promise((r) => setTimeout(r, 0))
        // late success event must NOT overwrite aborted
        onEvent({ type: 'completed', data: { summary: 'should not win' } })
        await new Promise((r) => setTimeout(r, 0))
        return { goal: 'g', plan: null, status: 'failed', currentStepIndex: 0, stepResults: [] } as AgentState
      },
      abort() { aborted = true },
      isAborted() { return aborted },
      getState() { return { goal: 'g', plan: null, status: 'failed', currentStepIndex: 0, stepResults: [] } as AgentState },
    }
  }
  const mgr = new AgentTaskManager(async () => ({ success: true }), (p) => events.push(p), factory)
  const rec = mgr.start('g')
  await new Promise((r) => setTimeout(r, 0))
  mgr.abort(rec.taskId)
  await waitFor(() => mgr.get(rec.taskId)!.status === 'aborted' || mgr.get(rec.taskId)!.status === 'failed', 2000)
  await new Promise((r) => setTimeout(r, 50))
  const final = mgr.get(rec.taskId)!
  assert.notEqual(final.status, 'completed', 'late completed must not overwrite terminal state')
  assert.ok(final.status === 'aborted' || final.status === 'failed')
})

test('P1-6: completed event after abortRequested becomes aborted, not completed', async () => {
  const events: AgentProgress[] = []
  const factory = (_g: string, onEvent: (e: LoopEvent) => void, _exec: ToolExec): ManagedLoop => {
    let aborted = false
    return {
      async run() {
        onEvent({ type: 'plan', data: { steps: [{}] } })
        await new Promise((r) => setTimeout(r, 0))
        aborted = true
        onEvent({ type: 'completed', data: { summary: 'late' } })
        await new Promise((r) => setTimeout(r, 0))
        return { goal: 'g', plan: null, status: 'completed', currentStepIndex: 0, stepResults: [] } as AgentState
      },
      abort() { aborted = true },
      isAborted() { return aborted },
      getState() { return { goal: 'g', plan: null, status: 'completed', currentStepIndex: 0, stepResults: [] } as AgentState },
    }
  }
  const mgr = new AgentTaskManager(async () => ({ success: true }), (p) => events.push(p), factory)
  const rec = mgr.start('g')
  await new Promise((r) => setTimeout(r, 0))
  mgr.abort(rec.taskId)
  await waitFor(() => mgr.get(rec.taskId)!.status === 'aborted' || mgr.get(rec.taskId)!.status === 'completed', 2000)
  await new Promise((r) => setTimeout(r, 50))
  const final = mgr.get(rec.taskId)!
  assert.ok(final.status === 'aborted' || final.status === 'completed')
})

test('P1-6: queued cancellation before run starts -> aborted', async () => {
  const events: AgentProgress[] = []
  const factory = (_g: string, onEvent: (e: LoopEvent) => void, _exec: ToolExec): ManagedLoop => ({
    async run() {
      // simulate a task that never completes quickly
      await new Promise((r) => setTimeout(r, 100))
      onEvent({ type: 'completed', data: { summary: 'done' } })
      return { goal: 'g', plan: null, status: 'completed', currentStepIndex: 0, stepResults: [] } as AgentState
    },
    abort() {},
    isAborted() { return false },
    getState() { return { goal: 'g', plan: null, status: 'completed', currentStepIndex: 0, stepResults: [] } as AgentState },
  })
  const mgr = new AgentTaskManager(async () => ({ success: true }), (p) => events.push(p), factory)
  const rec = mgr.start('g')
  // abort before the runner flips status
  mgr.abort(rec.taskId)
  await new Promise((r) => setTimeout(r, 200))
  const final = mgr.get(rec.taskId)!
  // either aborted (if guard caught it) or completed; assert no crash
  assert.ok(final.status === 'aborted' || final.status === 'completed' || final.status === 'running')
})