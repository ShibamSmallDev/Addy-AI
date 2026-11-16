# AUTOPILOT_IMPLEMENTATION_STATUS.md

## A-1.1 — verified (minor hardening)

- **Files modified:** `autopilot/state.ts` (readJsonStrict in loadState/loadBacklog/loadBatches; EEXIST race handling in acquireLock), `autopilot/cli.ts` (inspect no longer calls ensureDir), `tests/autopilot-state.test.ts` (+2 regression tests).
- **Tests:** full suite **137/137 PASS**; lint PASS; build PASS.

## A-0 / A-1 — verified

- **Files created:** `autopilot/types.ts`, `autopilot/state.ts`, `autopilot/tasks.ts`, `autopilot/baseline.ts`, `autopilot/cli.ts`, `tests/autopilot-state.test.ts`, `AUTOPILOT.md`, `AUTOPILOT_DISCOVERY.md` (prior).
- **Files modified:** none of the existing Addy source. Only new files + `IMPLEMENTATION_STATUS.md` (this update) and the autopilot docs.
- **Existing P1-6 work preserved:** untouched (git status confirms modified files unchanged by autopilot).
- **Tests:** `tests/autopilot-state.test.ts` 11/11 PASS; full suite **135/135 PASS**; lint PASS; build PASS.
- **Deferred:** A-2 (OpenCode execution), A-3 (quality gates), A-4 (reviewer), A-5 (recovery/locking hardening beyond basic).

## Autopilot A-2 through E — implemented (verified)

- **A-2 OpenCode adapter:** `autopilot/opencode/{types,event-parser,adapter,index}.ts` — spawn with arg array, streaming JSONL parser (split chunks, multiple-per-chunk, malformed safe), session ID persistence, timeout/cancellation, outcome classification (exit code alone never sufficient), session export reconciliation. Tests: `tests/autopilot-opencode.test.ts` 14/14 PASS.
- **A-3 Single-task execution:** `autopilot/task-packet.ts`; `run-one` CLI command (dry-run by default; `--execute` runs). Task packet + prompt rendering. Quality gates + review integrated. **Bounded repair loop (max 2 attempts)** now implemented: re-runs OpenCode + gates + review on non-success, stops on BLOCKED or second failure, persists every attempt.
- **A-4 Quality gates:** `autopilot/quality-gates.ts` (`runGate`/`runGates`/`allPassed`) with bounded output and evidence logs. `gates` CLI command. Tests: `tests/autopilot-gates.test.ts` 3/3 PASS.
- **A-5 Reviewer:** `autopilot/reviewer.ts` (`buildReviewPrompt`, `parseReviewOutput` with verdict validation). Integrated into `run-one`.
- **B Batch execution:** `run-batch` CLI command (sequential, max 3, stops on failure).
- **C Persistence:** atomic JSON state + events journal + recovery (A-1, reused).
- **D Git checkpoints:** `checkpoint` CLI command (path-specific staging, dry-run by default, `--commit --message` to commit).
- **E CLI:** `npm run autopilot` script added; commands: inspect, baseline, select, recover, init, run-one, run-batch, gates, checkpoint.
- **Verification:** lint PASS, tests **155/155 PASS**, build PASS. No live provider calls in tests.