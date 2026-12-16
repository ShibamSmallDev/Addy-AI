# AUDIT_CLEANUP_CANDIDATES.md

Potentially removable / redundant items. **Do not delete without verifying.**

## Files
- `agent_build/**` (PyInstaller output, incl. `.exe`/`.pkg`) — tracked build artifacts; remove only after confirming reproducible build + release process.
- `.claude/settings.local.json` — machine-specific; untrack + gitignore.
- `TODO.md`, `TODO_3D_MODEL.md` — stale avatar references; update or remove.
- `_fps_page.html`, `tmp_*.py` (11 scratch files) — untracked scratch; safe to delete only with user approval.
- `src/lib/desktop/DesktopDispatcher.ts` — frontend permission dispatcher; verify whether still used by UI before removal.

## Dependencies (verify before removing)
- `three`, `pixi.js`, `ollama`, `@types/three` — listed in lockfile root; check `package.json` usage (avatar system removed).
- `@xenova/transformers` — heavy; used for embeddings (memory). Verify usage.
- `sql.js` — used for SQLite; keep.

## Modules / abstractions
- `agent/loop.ts` (329 lines) + `agent/task-manager.ts` (163 lines) — small; keep.
- `server.ts` (4048 lines) — hotspot; split only in a dedicated refactor task.
- `execution/permission-service.ts` + `src/lib/desktop/DesktopDispatcher.ts` — two permission models at different layers; reconcile in Phase 3.

## Redundant implementations
- None confirmed beyond the above. Dynamic imports (`contentFilter`, `desktop-agent-client`) are intentional (avoid circular imports).

## Verification before removal
For each candidate: search all references (including dynamic imports, Electron entry points, reflection), run lint/tests/build, confirm no runtime use, get user approval for deletion.