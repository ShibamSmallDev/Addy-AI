import fs from 'node:fs';
import path from 'node:path';
import { stateDir, ensureDir, acquireLock, loadState, saveState, loadBacklog, saveBacklog, loadBatches, saveBatches, recover, appendEvent } from './state';
import { validateBacklog, selectBatch, assertBatchSize } from './tasks';
import { captureBaseline } from './baseline';
import { SCHEMA_VERSION } from './types';
import { runOpenCode } from './opencode';
import { runGates, allPassed, DEFAULT_GATES, PYTHON_GATES } from './quality-gates';
import { buildTaskPacket, renderTaskPrompt } from './task-packet';
import { buildReviewPrompt, parseReviewOutput } from './reviewer';
import { execSync } from 'node:child_process';

const args = process.argv.slice(2);
const cmd = args[0] || 'inspect';
const root = process.cwd();
const dir = stateDir(root);

function print(obj: unknown): void { console.log(JSON.stringify(obj, null, 2)); }

function git(cmd: string, r: string): string {
  try { return execSync(`git ${cmd}`, { cwd: r, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return ''; }
}

function cmdInspect(): void {
  const state = fs.existsSync(path.join(dir, 'state.json')) ? loadState(dir) : null;
  const backlog = loadBacklog(dir);
  const batches = loadBatches(dir);
  const lp = path.join(dir, 'locks', 'controller.lock');
  const locked = fs.existsSync(lp);
  print({ state, backlog, batches, locked });
}

function cmdBaseline(): void {
  const lock = acquireLock(dir);
  try {
    const r = captureBaseline(root);
    appendEvent(dir, { ts: new Date().toISOString(), type: 'baseline_captured' });
    print({ ok: true, baseline: r });
  } finally { lock(); }
}

function cmdSelect(dryRun: boolean): void {
  const lock = acquireLock(dir);
  try {
    const backlog = loadBacklog(dir);
    if (!backlog) { console.error('No backlog found.'); process.exit(1); }
    const errors = validateBacklog(backlog);
    if (errors.length) { console.error('Backlog validation errors:', errors); process.exit(1); }
    const selected = selectBatch(backlog);
    assertBatchSize(selected.map((t) => t.id));
    if (dryRun) {
      print({ dryRun: true, selected: selected.map((t) => ({ id: t.id, title: t.title })) });
      appendEvent(dir, { ts: new Date().toISOString(), type: 'select_dry_run', data: { ids: selected.map((t) => t.id) } });
    } else {
      const batches = loadBatches(dir);
      const batch = { id: `batch_${Date.now()}`, taskIds: selected.map((t) => t.id), createdAt: new Date().toISOString(), status: 'planned' as const };
      batches.batches.push(batch);
      saveBatches(dir, batches);
      const state = loadState(dir);
      state.currentBatchId = batch.id;
      state.status = 'idle';
      saveState(dir, state);
      print({ ok: true, batch });
      appendEvent(dir, { ts: new Date().toISOString(), type: 'batch_planned', batchId: batch.id, data: { ids: batch.taskIds } });
    }
  } finally { lock(); }
}

function cmdRecover(): void {
  const lock = acquireLock(dir);
  try {
    const r = recover(dir);
    print(r);
  } finally { lock(); }
}

function cmdInit(): void {
  const lock = acquireLock(dir);
  try {
    ensureDir(dir);
    if (!fs.existsSync(path.join(dir, 'state.json'))) {
      saveState(dir, { schemaVersion: SCHEMA_VERSION, status: 'idle', currentBatchId: null, startedAt: null, pid: null, updatedAt: new Date().toISOString() });
    }
    print({ ok: true, dir });
  } finally { lock(); }
}

async function cmdRunOne(execute: boolean, dryRun: boolean): Promise<boolean> {
  const lock = acquireLock(dir);
  try {
    const backlog = loadBacklog(dir);
    if (!backlog) { console.error('No backlog found.'); process.exit(1); }
    const errors = validateBacklog(backlog);
    if (errors.length) { console.error('Backlog validation errors:', errors); process.exit(1); }
    const selected = selectBatch(backlog, 1);
    if (selected.length === 0) { print({ ok: false, message: 'No eligible task.' }); return false; }
    const task = selected[0];
    const packet = buildTaskPacket(task, root);
    const reportsDir = path.join(dir, 'reports');
    fs.mkdirSync(reportsDir, { recursive: true });
    fs.writeFileSync(path.join(reportsDir, `${task.id}.packet.json`), JSON.stringify(packet, null, 2), 'utf8');

    if (dryRun || !execute) {
      print({ dryRun: true, task: { id: task.id, title: task.title }, packet });
      appendEvent(dir, { ts: new Date().toISOString(), type: 'run_one_dry_run', taskId: task.id });
      return true;
    }

    // mark claimed
    task.status = 'in_progress';
    const t = backlog.tasks.find((x) => x.id === task.id)!;
    t.status = 'in_progress';
    saveBacklog(dir, backlog);
    const state = loadState(dir);
    state.status = 'running';
    state.currentBatchId = task.id;
    state.startedAt = new Date().toISOString();
    saveState(dir, state);
    appendEvent(dir, { ts: new Date().toISOString(), type: 'task_claimed', taskId: task.id });

    const baseCommit = packet.baseCommit;

    let repairAttempt = 0;
    let result: any = null;
    let gateResults: any[] = [];
    let gatesPassed = false;
    let reviewVerdict: string = 'BLOCKED';
    let reviewFindings: any[] = [];
    let blocked = false;

    while (repairAttempt < 2 && !blocked) {
      repairAttempt++;
      const repairSuffix = repairAttempt === 1
        ? ''
        : '\n\nREPAIR ATTEMPT ' + repairAttempt + ': Previous attempt failed. Address these review findings exactly: ' + JSON.stringify(reviewFindings);
      const prompt = renderTaskPrompt(packet) + repairSuffix;

      result = await runOpenCode({ prompt, model: 'opencode/beam-free', cwd: root, timeoutMs: packet.timeoutMs });

      const sessionDir = path.join(dir, 'sessions');
      fs.mkdirSync(sessionDir, { recursive: true });
      if (result.sessionId) {
        fs.writeFileSync(path.join(sessionDir, `${task.id}.session.json`), JSON.stringify({ sessionId: result.sessionId, taskId: task.id, model: 'opencode/beam-free', outcome: result.outcome, attempt: repairAttempt }, null, 2), 'utf8');
      }
      appendEvent(dir, { ts: new Date().toISOString(), type: 'opencode_run_complete', taskId: task.id, data: { outcome: result.outcome, sessionId: result.sessionId, exitCode: result.exitCode, attempt: repairAttempt } });

      // quality gates (never ignored)
      gateResults = runGates([...DEFAULT_GATES, ...PYTHON_GATES], root, 300000, path.join(reportsDir, task.id));
      gatesPassed = allPassed(gateResults);
      fs.writeFileSync(path.join(reportsDir, `${task.id}.gates.json`), JSON.stringify(gateResults, null, 2), 'utf8');

      // review (only if gates passed)
      reviewVerdict = 'BLOCKED';
      reviewFindings = [];
      if (gatesPassed) {
        const diff = git('diff', root) + '\n' + git('diff --cached', root);
        const gateSummary = gateResults.map((g: any) => `${g.id}: ${g.status} (exit ${g.exitCode})`).join('\n');
        const reviewPrompt = buildReviewPrompt(task.id, baseCommit, diff, [], gateSummary);
        const reviewRun = await runOpenCode({ prompt: reviewPrompt, model: 'opencode/beam-free', cwd: root, timeoutMs: 300000 });
        const textOut = reviewRun.events.filter((e: any) => e.type === 'text').map((e: any) => (e.data?.part as any)?.text || '').join('\n');
        const parsed = parseReviewOutput(textOut || reviewRun.events.map((e: any) => e.raw).join('\n'));
        // malformed reviewer output never counts as approval
        if (parsed.parseError && !parsed.verdict) {
          reviewVerdict = 'BLOCKED';
        } else {
          reviewVerdict = parsed.verdict;
        }
        reviewFindings = parsed.findings;
        fs.writeFileSync(path.join(reportsDir, `${task.id}.review.json`), JSON.stringify({ verdict: reviewVerdict, findings: reviewFindings, attempt: repairAttempt, parseError: parsed.parseError }, null, 2), 'utf8');
      }

      const success = result.outcome === 'succeeded' && gatesPassed && (reviewVerdict === 'APPROVED' || reviewVerdict === 'APPROVED_WITH_NOTES');
      if (success) break;

      // BLOCKED stops immediately; CHANGES_REQUIRED triggers another repair (if attempts remain)
      if (reviewVerdict === 'BLOCKED') { blocked = true; break; }
      if (repairAttempt >= 2) break;
    }

    const success = result.outcome === 'succeeded' && gatesPassed && (reviewVerdict === 'APPROVED' || reviewVerdict === 'APPROVED_WITH_NOTES');
    const t2 = backlog.tasks.find((x) => x.id === task.id)!;
    t2.status = success ? 'verified' : 'blocked';
    saveBacklog(dir, backlog);
    state.status = success ? 'idle' : 'blocked';
    state.currentBatchId = null;
    saveState(dir, state);

    print({ ok: success, task: task.id, outcome: result.outcome, gatesPassed, reviewVerdict, reviewFindings, repairAttempts: repairAttempt, blocked });
    appendEvent(dir, { ts: new Date().toISOString(), type: 'run_one_complete', taskId: task.id, data: { outcome: result.outcome, gatesPassed, reviewVerdict, repairAttempts: repairAttempt, blocked } });
    return success;
  } finally { lock(); }
}

function cmdGates(): void {
  const lock = acquireLock(dir);
  try {
    const results = runGates([...DEFAULT_GATES, ...PYTHON_GATES], root, 300000, path.join(dir, 'reports'));
    print({ results, allPassed: allPassed(results) });
  } finally { lock(); }
}

async function cmdRunBatch(): Promise<void> {
  const backlog = loadBacklog(dir);
  if (!backlog) { console.error('No backlog found.'); process.exit(1); }
  const errors = validateBacklog(backlog);
  if (errors.length) { console.error('Backlog validation errors:', errors); process.exit(1); }
  const results: any[] = [];
  let ok = true;
  for (let i = 0; i < 3; i++) {
    const freshBacklog = loadBacklog(dir)!;
    const selected = selectBatch(freshBacklog, 1);
    if (selected.length === 0) break;
    const taskOk = await cmdRunOne(true, false);
    results.push({ task: selected[0].id, ok: taskOk });
    if (!taskOk) { ok = false; break; }
  }
  print({ ok, results });
}

async function main(): Promise<void> {
  switch (cmd) {
    case 'inspect': cmdInspect(); break;
    case 'baseline': cmdBaseline(); break;
    case 'select': cmdSelect(args.includes('--dry-run')); break;
    case 'recover': cmdRecover(); break;
    case 'init': cmdInit(); break;
    case 'run-one': await cmdRunOne(args.includes('--execute'), args.includes('--dry-run')); break;
    case 'gates': cmdGates(); break;
    case 'checkpoint': cmdCheckpoint(); break;
    default:
      console.error(`Unknown command: ${cmd}`);
      console.error('Commands: inspect, baseline, select [--dry-run], recover, init, run-one [--dry-run|--execute], gates, checkpoint');
      process.exit(1);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });

function cmdCheckpoint(): void {
  const commit = args.includes('--commit');
  const msgIdx = args.indexOf('--message');
  const message = msgIdx >= 0 ? args[msgIdx + 1] : null;
  const modified = git('diff --name-only', root).split(/\r?\n/).filter(Boolean);
  print({ candidatePaths: modified, commit, message });
  if (!commit) {
    console.error('Dry run. Pass --commit --message "..." to commit (exact paths only).');
    return;
  }
  if (!message) { console.error('--message required with --commit'); process.exit(1); }
  if (modified.length === 0) { console.error('No changes to commit.'); process.exit(1); }
  for (const p of modified) {
    execSync(`git add -- ${JSON.stringify(p)}`, { cwd: root, stdio: 'inherit' });
  }
  const stat = git('diff --cached --stat', root);
  print({ stagedStat: stat });
  execSync(`git commit -m ${JSON.stringify(message)}`, { cwd: root, stdio: 'inherit' });
  const sha = git('rev-parse HEAD', root);
  print({ committed: true, sha });
}