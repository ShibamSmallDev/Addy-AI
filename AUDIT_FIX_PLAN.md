# AUDIT_FIX_PLAN.md — prioritized remediation

## 1. Critical security and reliability (do first)
1. Add CSP + `will-navigate` restriction + explicit `sandbox: true` in Electron (`electron/main.cjs`, `index.html`).
2. Remove tracked PyInstaller artifacts and `.claude/settings.local.json` from git (with approval).
3. Reconcile lockfile with `package.json` (select react version; remove stale deps after usage check).

## 2. High-priority functional bugs
4. Fix duplicate `"description"` key in `package.json`.
5. Add CI workflows (`.github/workflows`) running lint/test/build/python.
6. Add Python test harness for `desktop_agent/`.

## 3. Integration and lifecycle fixes
7. Wire retrieval-before-planning into `agent/loop.ts` (memory 2.0).
8. Implement durable task engine (SQLite journal, checkpoints, crash recovery) — Phase 2.
9. Centralize permission categories (browser nav/form submit, messages/email, purchases, power) + audit log + approval UI — Phase 3.

## 4. Medium-priority improvements
10. Split `server.ts` into domain modules (routes, agent, sidecar, WS).
11. Add structured cross-process logging + correlation IDs.
12. Code-split frontend bundle (>500 kB).
13. Add Electron IPC layer with sender/payload validation (if needed).

## 5. Low-priority cleanup
14. Update stale docs (`TODO.md`, `TODO_3D_MODEL.md`).
15. Align frontend/backend permission models (document boundary).
16. Remove tracked scratch? (user decision; currently preserved).

## 6. Optional architectural improvements
17. Avatar/presentation abstraction rebuild (after reliability).
18. Voice turn detection / barge-in guarantees.
19. Skills 2.0 (manifests, registry, versioning).
20. Evidence-based verification pipeline.

### Dependencies
- 1 before any renderer-facing feature work.
- 2/3 before release.
- 7 depends on 1 (planning failures must be explicit first — already done P1-1/P1-2).
- 8 depends on P1-6 (stable states) — done.
- 9 depends on P1-4 (permission boundary) — done.

### Implementation order
Critical (1-3) → High (4-6) → Integration (7-9) → Medium (10-13) → Low (14-16) → Optional (17-20).