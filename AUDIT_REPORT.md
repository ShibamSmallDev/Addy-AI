# AUDIT_REPORT.md — Addy-AI Full Repository Audit

**Date:** 17 November 2026
**Auditor:** Beam Free (OpenCode)
**Scope:** entire repository (read-only; no source modified)
**HEAD:** `1098a07` on `main` (2 commits ahead of origin/main, unpushed)

## 1. Repository structure

Top-level: `agent/`, `autopilot/`, `database/`, `desktop_agent/` (Python), `electron/`, `execution/`, `lib/`, `memory/`, `orchestration/`, `providers/`, `skills/`, `src/` (React), `tests/` (13 test files), `tools/`, `workspace/`, `config/`, `docs/`. Plus root servers (`server.ts` 4048 lines, `server_*.ts`), `package.json`, `tsconfig.json`, `vite.config.ts`, `electron-builder.yml`. No `.github/` (no CI). Python sidecar has 25 tool modules + `registry.py`, `main.py`, `operations.py`.

## 2. Architecture overview

Electron shell (contextIsolation ON, nodeIntegration OFF, narrow preload) → React 19 UI → Express/WS server (`server.ts`) → two execution paths:
1. OpenCode path (`execution/execution-service.ts` + `mcp-service.ts`) — permission-checked via `DefaultPermissionService`.
2. Desktop-agent path (`callDesktopAgent` → HTTP to Python FastAPI sidecar :8765) — now permission-checked (P1-4), locked (P1-5), cancellation-aware (P1-6).

Cognitive layer: `providers/ProviderManager` (Gemini only), `agent/loop.ts` (ReAct planner + self-heal), `memory/` (store/retriever/embeddings/curator). Orchestration: `agent/task-manager.ts` (in-memory). Persistence: sql.js SQLite (conversations/messages/memories/settings), phasex tables, JSON files.

## 3. Systems and integration status

- Agent loop → planner → validator → tool execution: **integrated & tested** (P1-1/P1-2). Plans validated against real `DESKTOP_TOOLS`.
- Permission → approval → execution boundary: **partially integrated**. `DefaultPermissionService` wired into OpenCode + MCP + desktop path (P1-4). Approval is in-memory, session-scoped; no UI, no audit log, no persistence. Missing categories (browser nav/form submit, messages/email, purchases, power) still roadmap.
- Task manager → cancellation → cleanup: **in-memory only**; terminal-state immutability added (P1-6). No persistence/crash recovery.
- TS desktop client → Python sidecar: **integrated** with op IDs, dedup, reconciliation, eviction tombstones (P1-3).
- Electron main → preload → renderer: **basic isolation present**; no CSP, no `will-navigate`, no IPC (none used).
- Frontend state → backend events → UI: **WS broadcast present**; not deeply audited.
- Memory → context → agent: **implemented** (immediate extraction, recall, consolidation, curator decay); retrieval-before-planning hook not wired into `agent/loop.ts`.
- Settings → persistence → startup: **implemented** via sql.js + JSON files.
- Autopilot → OpenCode → gates → reviewer → Git: **implemented as developer tool** (A-0..E), verified at component level; no live run executed.

## 4. Confirmed bugs (selected, high-signal)

- **D8** `package.json` duplicate `"description"` key (lines 4, 57) — esbuild warns. (`package.json`)
- **D9** Lockfile root out of sync with `package.json` (stale `three`/`pixi.js`/`ollama`/`@types/three`, react version mismatch). `npm ci --dry-run` exits 0 but plans removals.
- **D10** PyInstaller build output tracked in git (`agent_build/**` incl. `.exe`).
- **D11** `.claude/settings.local.json` tracked (machine-specific).
- **D12** No CSP in `index.html`; no `will-navigate` guard in Electron main.
- **D13** No CI workflows.
- **R1** Task terminal states: guarded in P1-6 for task-manager, but `AgentLoop` status transitions not similarly guarded (low risk).
- **server.ts** 4048 lines — change-risk hotspot (routes, agent loop, sidecar lifecycle, WS in one file).
- Python sidecar has zero tests (R5).

## 5. Suspected risks (unverified)
- Voice/chat/task state contradictions (barge-in, overlapping speech) — not inspected in depth (R3).
- `server.ts` size as structural risk (R4).
- Electron `sandbox` not explicitly set (relies on default).
- Voice systems not audited.

## 6. Security findings
- Electron: `contextIsolation: true`, `nodeIntegration: false`, narrow preload (only `isDesktop`, `getScreenStream`), window-open → external browser, media permission handler. **No CSP**, no `will-navigate`, `sandbox` not explicit. (Medium)
- Permission service default-deny for unknown categories; `SYSTEM_CHANGE` always DENY. Desktop path now gated (P1-4). Approval in-memory only; no audit log; no UI.
- No unauthenticated remote endpoints beyond localhost; server binds `BIND_HOST`. HTTPS optional (certs).
- `.env*` gitignored; tracked tree secret scan clean (only fake test keys).
- No raw secrets in logs observed (redaction not systematically applied).
- Python sidecar exposes all `DESKTOP_TOOLS`; allow-list enforced at Node boundary. Two-step power confirmation in Python.

## 7. Performance findings
- Frontend bundle 521.9 kB (chunk >500 kB warning). Not blocking.
- `server.ts` single file; no code-splitting.
- Polling/watchdog every 10s (acceptable).
- No unbounded queues observed in audited paths.

## 8. Dead code / cleanup candidates
- Removed in prior commit: avatar engine (14 files), `LocalProvider`/`OpenRouterProvider`, `TaskClassifier`, `WorkspaceWatcher`, `specialist-registry`, `BrowserAgent`/`CronPanel`/`HolographicProjector`/`AvatarLab`, `addy.glb`.
- Stale references in `TODO.md`, `TODO_3D_MODEL.md`.
- Tracked PyInstaller output `agent_build/**`.
- `.claude/settings.local.json` tracked.
- Lockfile stale deps.
- `src/lib/desktop/DesktopDispatcher.ts` is a separate (frontend) permission system — potential duplicate of `DefaultPermissionService` (different layer: renderer vs server). Not removed; both serve different boundaries.

## 9. Incomplete features
- Durable task engine (SQLite journal, checkpoints, crash recovery) — not started.
- Memory categories (episodic/semantic/procedural/project), retrieval-before-planning — not started.
- Skills 2.0 (manifests, registry, versioning) — not started.
- Evidence-based verification pipeline — not started.
- Avatar/presentation abstraction (avatar currently removed entirely).
- Voice turn detection / barge-in guarantees — unverified.
- Structured cross-process logging, correlation IDs, Control Center — not started.
- CI workflows — none.

## 10. Test results (this audit)

- `npm run lint` (`tsc --noEmit`): **PASS**, exit 0
- `npm test`: **155/155 PASS**, 0 fail, 0 skipped (duration ~11s)
- `npm run build`: **PASS** (vite + esbuild; only pre-existing D8 warning)
- Python: `py_compile` not re-run this audit (no Python changed since last verified PASS); last run PASS (123 tools import smoke).
- No CI to run automatically.

## 11. Areas that could not be verified
- Live Electron app startup/packaging (not run).
- Python sidecar live execution (desktop automation not exercised).
- Live provider calls (cost/quota; avoided).
- Voice/barge-in behavior (uninspected).
- Memory retrieval quality (only unit-level).
- Autopilot live `run-one --execute` (not run).

## 12. Five most urgent issues
1. No CI workflows (D13) — regressions can ship silently.
2. No CSP / `will-navigate` guard (D12) — Electron renderer hardening gap.
3. Tracked PyInstaller binaries + machine-specific settings in git (D10/D11).
4. Lockfile drift (D9) — clean installs may remove needed packages.
5. Duplicate `description` key in `package.json` (D8) — build warning.

## 13. Safety verdicts
- **Safe to continue developing:** Yes, with care. Core TypeScript compiles, tests pass, build passes.
- **Safe to run agent autonomously on real tasks:** Partially — only in dry-run mode or with a narrowly scoped, harmless backlog task on a clean tree; `--execute` modifies the working tree and has not been exercised end-to-end.
- **Safe to use Autopilot on real tasks:** Not yet for `--execute`; dry-run/inspect/gates are safe. The bounded repair loop is implemented but untested against a live provider. No push/merge should occur without explicit approval.

---

See `AUDIT_FINDINGS.json`, `AUDIT_CLEANUP_CANDIDATES.md`, `AUDIT_FIX_PLAN.md` for structured detail.