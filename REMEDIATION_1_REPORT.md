# REMEDIATION_1_REPORT.md — Security + Repository Integrity (Remediation Task 1)

## Changed files
- `index.html` — added restrictive CSP meta tag.
- `electron/main.cjs` — added `will-navigate` handler (prevents in-app navigation away from local backend origin; external links open in system browser).
- `package.json` — removed duplicate `"description"` key (kept the first).
- `package-lock.json` — reconciled to `package.json` (removed stale `three`, `pixi.js`, `ollama`, `@types/three` and transitive deps; react version now `^19.2.1`).
- `.gitignore` — added `agent_build/` and `.claude/settings.local.json` (plus existing `.autopilot/`).
- `agent_build/**` (15 tracked files) and `.claude/settings.local.json` — untracked via `git rm --cached` (local files preserved).
- `REMEDIATION_1_REPORT.md` (this file).

## Electron security
- CSP added (default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob: media:; connect-src 'self' ws: wss: http://localhost:* https:; object-src 'none'; base-uri 'self'; frame-ancestors 'none').
- `will-navigate` guard added: only `SERVER_ORIGIN` allowed in-app; other http(s) URLs handed to `shell.openExternal`.
- `sandbox` left at Electron default (not explicitly set) to preserve `desktopCapturer` in the preload — documented exception; `contextIsolation: true`, `nodeIntegration: false` unchanged.
- `setWindowOpenHandler` (existing) preserved.

## package.json
- Duplicate `description` key removed; metadata intact.

## Dependencies / lockfile
- Stale entries (`three`, `pixi.js`, `ollama`, `@types/three` + transitive) removed from lockfile root via `npm install --package-lock-only`.
- `npm ci --dry-run` now exits 0 with no planned removals (lockfile consistent).
- No unrelated package upgrades performed.

## Repository hygiene
- `agent_build/` (15 files) and `.claude/settings.local.json` untracked (local copies preserved).
- `.gitignore` updated to ignore them. Scratch files (`tmp_*.py`, `_fps_page.html`) left untouched (per safety rules).

## Verification
- `npm run lint`: PASS (exit 0)
- `npm test`: **155/155 PASS**, 0 fail
- `npm run build`: PASS (only pre-existing chunk-size warning)
- `npm ci --dry-run`: PASS (exit 0, no planned removals)

## Remaining risks / manual approval needed
- `sandbox` not explicitly enabled (desktopCapturer compatibility) — needs runtime verification.
- CSP is permissive (`unsafe-eval`, `unsafe-inline`) to support Vite dev + inline WebGL polyfill; tighten further only after testing.
- Removing tracked artifacts from history (git filter) not done (only untracked from index); full history rewrite requires explicit approval.
- No CI yet (separate task).