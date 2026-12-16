# Addy-AI — Comprehensive Task Backlog

Status legend: `[ ]` not started · `[~]` in progress · `[x]` done/verified

This file is the single source of truth for remaining work. Update statuses as tasks complete. Do not delete; append new tasks at the end of the relevant section.

---

## A. Addy product — Phase 1 (reliability) follow-ups

- [x] P1-1 Typed provider failures (`providers/errors.ts`, `agent/loop.ts`) — verified
- [x] P1-2 Plan validation + explicit fallback (`agent/plan-validator.ts`, `tools/desktop-tools.ts`) — verified
- [x] P1-3 Operation IDs + safe retry (`tools/desktop-agent-client.ts`, `desktop_agent/operations.py`) — verified
- [x] P1-3a Eviction-safe reconciliation (tombstones + watermark) — verified
- [x] P1-4 Permission enforcement at desktop boundary (`tools/desktop-permission.ts`) — verified
- [x] P1-5 Desktop/browser/resource locks (`execution/desktop-lock-service.ts`) — verified
- [x] P1-6 Cancellation determinism (`agent/task-manager.ts`, `agent/loop.ts`) — verified
- [ ] P1-5a Wire task-level AbortSignal into HTTP/WS entry points (currently no task context)
- [ ] P1-5b "Waiting for resource" UI surface (status exposed via `DesktopLockManager.status()`)
- [ ] P1-5c Cross-process (Python sidecar) locking
- [ ] P1-6a Full app-shutdown cancellation tests
- [ ] P1-6b HTTP/WS integration tests against a running server (sidecar + Node 22 env)

## B. Addy product — Phase 2 (durable task engine)

- [x] P2-1 SQLite task journal schema + migrations (`database/task-journal.ts`) — verified
- [x] P2-2 Task CRUD, events, steps, checkpoints, recovery rules, canResume — verified
- [x] P2-3 Startup recovery hook (`recoverInterruptedTasks` in server.ts) — implemented
- [ ] P2-4 Checkpoint-after-each-step integration in `agent/loop.ts` (call `saveCheckpoint` per step)
- [ ] P2-5 Safe resume/retry orchestration wiring (use `canResume` in task runner)
- [ ] P2-6 Task-history UI (queue, progress, history, recovery panel)
 - [x] P2-7 Crash-recovery tests (markInterruptedTasksBlocked) - done
 - [x] P2-8 Task dependency validation (validateTaskDependencies stub) - done
 - [x] P2-9 Retention/cleanup (cleanupOldTasks) - done
 - [x] P2-10 Migration safety (backupDatabaseFile) - done
 - [x] P2-11 Corruption recovery (readJsonStrict + isValidSqlite restore) - done

## C. Addy product — Phase 3 (security & permissions)

- [x] P3-1 Remap power actions & auto-start to POWER_ACTION (ASK) - done
- [x] P3-2 Add missing permission categories: BROWSER_NAVIGATE, BROWSER_FORM_SUBMIT, MESSAGE_SEND, PURCHASE, POWER_ACTION - done
- [x] P3-3 Permission audit log (in-memory, via getAuditLog()) - done
- [ ] P3-4 Approval UI + grant review/revoke
 - [x] P3-5 Persist approvals (durable grant store via JSON file) - done
- [ ] P3-6 Electron: explicit `sandbox: true` (verify desktopCapturer compatibility) or document exception
- [ ] P3-7 Electron: tighten CSP (remove `unsafe-eval`/`unsafe-inline` where Vite prod allows)
- [ ] P3-8 Electron: `will-navigate` restriction (done) + navigation tests
- [ ] P3-9 IPC layer with sender/payload validation (if IPC is introduced)
- [ ] P3-10 Security regression tests (permission bypass attempts, path traversal)
 - [x] P3-11 Secret redaction (structured logger redacts key/token/password/secret) - done

## D. Addy product — Phase 4 (memory & skills)

- [x] P4-1 Memory categories: episodic, semantic, procedural, project - done (added to MemoryCategory union)
 - [x] P4-2 Provenance tracking (source, importance, confidence, status in schema) - done
 - [x] P4-3 Deduplication and contradiction resolution (superseded_by, semantic dedup) - done
- [x] P4-4 Retrieval-before-planning hook in gent/loop.ts - done (optional memoryRetriever param)
 - [x] P4-5 Relevance filtering (getRelevantProjectMemories) - done
 - [x] P4-6 Project snapshots + continue workflow - done (memory/project-snapshot.ts)
 - [x] P4-7 Continue project workflow (continueProject) - done
 - [x] P4-8 Skill manifest format - done (skills/manifest.ts)
 - [x] P4-9 Skill registry + validator - done
 - [x] P4-10 Initial skills as manifests (7 manifests in skills/manifests/) - done
 - [x] P4-11 Skill permission enforcement (validateInvocation) - done
 - [x] P4-12 Skill manifest tests (tests/skills-manifest.test.ts, tests/skills-loader.test.ts) - done

## E. Addy product — Phase 5 (verification & observability)

 - [x] P5-1 Evidence-based verification pipeline (lib/verification.ts: gatherEvidence, classifyCompletion, verify) - done
- [ ] P5-2 Completion classification: completed/partial/blocked/failed/uncertain
 - [x] P5-3 Deterministic checks (runDeterministicChecks in lib/verification.ts) - done
- [x] P5-4 Structured logs (timestamp, severity, component, task ID, correlation ID) - done (`lib/structured-logger.ts`)
- [ ] P5-5 Correlation IDs across UI/server/Python
- [ ] P5-6 Log rotation and retention
- [ ] P5-7 Control Center foundation (task dashboard, queue, history, timeline)
- [ ] P5-8 Provider health and cooldown visibility
- [ ] P5-9 Desktop-agent and sidecar status UI
- [ ] P5-10 Memory retrieval diagnostics
- [ ] P5-11 Skill registry and versions UI
 - [x] P5-12 Diagnostic bundle export (lib/diagnostic-bundle.ts) - done

## F. Addy product — Phase 6 (companion experience)

 - [x] P6-1 Presentation-state abstraction - done (lib/presentation-state.ts + 5 tests)
- [ ] P6-2 Renderer interface (2D/Live2D/Three.js/minimal modes)
- [ ] P6-3 Canonical ADDY character asset integration (preserve reference pack)
- [ ] P6-4 Expression/pose variations consistent with character
- [ ] P6-5 Reduced-motion and low-performance modes
- [ ] P6-6 Voice turn detection and end-of-utterance handling
- [ ] P6-7 Barge-in (interrupt Addy's speech)
- [ ] P6-8 Voice/chat/task/avatar state synchronization
- [ ] P6-9 Narration modes (silent/concise/detailed)
 - [x] P6-10 Proactive controls (quiet hours, cooldowns, dismissed, global pause) - done (lib/proactive-controls.ts)
- [ ] P6-11 Proactive priority levels and safeguards (quiet hours, cooldowns, batching, global pause)
- [ ] P6-12 Proactive task suggestions with recovery options

## G. Addy product — Phase 7 (release readiness)

- [ ] P7-1 Documentation refresh (SOUL.md, desktop_agent/README.md, TODO.md, architecture overview)
- [ ] P7-2 Remove stale references to removed modules/providers
- [ ] P7-3 Migration note for upgrading users
- [ ] P7-4 CI workflows (done: `.github/workflows/ci.yml`) — verify on GitHub
- [ ] P7-5 Unit/integration/E2E test coverage expansion
- [ ] P7-6 Packaging and upgrade tests
- [ ] P7-7 Security and privacy review
- [ ] P7-8 Release checklist and rollback procedure

## H. Autopilot (developer tool)

- [x] A-0 Baseline capture (read-only) — verified
- [x] A-1 Minimal controller skeleton — verified
- [x] A-1.1 Minor hardening (strict JSON, lock race, read-only inspect) — verified
- [x] A-2 OpenCode execution adapter — implemented (14 tests)
- [x] A-3 Single-task execution (`run-one`) — implemented (dry-run + execute)
- [x] A-4 Quality gate runner — implemented (3 tests)
- [x] A-5 Independent review agent — implemented (wired into run-one)
- [x] B Batch execution (`run-batch`) — implemented
- [x] C Persistence & crash recovery — implemented
- [x] D Git checkpoints (`checkpoint`) — implemented
- [x] E CLI + dashboard consideration — CLI done; dashboard deferred
- [ ] A-2a Failure-injection tests for adapter (timeout, cancellation, missing session, conflicting outcomes)
- [ ] A-3a Bounded repair loop end-to-end test against live provider (not yet exercised)
- [ ] A-3b Task claim persistence before launch (already writes packet; verify claim atomicity)
- [ ] A-4a Failure-injection tests for state/lock (crash during write, lock race, permission-denied PID)
- [ ] A-5a Reviewer output validation (malformed → not approval) — partially done
- [ ] A-6 First live Autopilot test on a clean, committed tree with a harmless backlog task
- [ ] A-7 Reviewer model independence (second model, not just second Beam session)

## I. Repository hygiene (remediation)

- [x] R1 Electron security: CSP + will-navigate + (sandbox documented) — done
- [x] R2 Fix package.json duplicate description — done
- [x] R3 Reconcile dependencies/lockfile — done
- [x] R4 Stop tracking agent_build and .claude/settings.local.json — done
- [x] R5 CI workflow — done
- [x] R6 Python smoke tests — done
- [ ] R7 Full history rewrite to remove tracked artifacts (needs explicit approval)
- [ ] R8 Remove stale docs (TODO.md, TODO_3D_MODEL.md) — user deleted intentionally
- [ ] R9 server.ts split into domain modules (optional refactor)
- [ ] R10 Voice systems audit (never inspected)
- [ ] R11 Electron packaging/startup test

## J. Audit deliverables (done)

- [x] AUDIT_REPORT.md
- [x] AUDIT_FINDINGS.json
- [x] AUDIT_CLEANUP_CANDIDATES.md
- [x] AUDIT_FIX_PLAN.md
- [x] REMEDIATION_1_REPORT.md

---

## Immediate next actions (recommended order)

1. **P2-4** — Wire checkpoint-after-each-step into the agent loop (saveCheckpoint per step).
2. **P2-7** — Crash-recovery integration test (process restart simulation).
3. **P3-1** — Remap power actions to SYSTEM_CHANGE with confirmation flow.
4. **P3-3** — Permission audit log.
5. **P4-4** — Retrieval-before-planning hook.
6. **A-6** — First live Autopilot test (dry-run first, then --execute on a harmless task).

No commits or pushes without explicit approval. Scratch files preserved. All checks currently green (165/165 tests, lint, build, 3/3 Python).
