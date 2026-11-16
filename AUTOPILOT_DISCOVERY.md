# AUTOPILOT_DISCOVERY.md — Addy-AI Development Autopilot (Phase A discovery)

**Date:** 12 November 2026
**Mode:** strictly read-only discovery (no source code, tests, or config changed)
**Repository:** `ShibamSmallDev/Addy-AI` at `C:\MY PROJECTS\Addy AI`

> Confirmed facts are stated as facts. Anything inferred or unverified is explicitly labelled **(assumption)** or **(unverified)**.

---

## 1. Confirmed environment details

- **OS:** Windows (win32). Node v24.19.0, Python 3.11.7, opencode CLI v2.2.7.
- **Git:** branch `main`, HEAD `605f654` (`feat(phase1): P1-1 … P1-6 …`). Working tree is **dirty** with uncommitted P1-6 work plus untracked scratch files. Modified: `IMPLEMENTATION_STATUS.md`, `agent/loop.ts`, `agent/task-manager.ts`, `execution/index.ts`, `server.ts`, `tools/desktop-permission.ts`. Untracked: `execution/desktop-lock-service.ts`, `tests/cancellation-determinism.test.ts`, `tests/desktop-locks.test.ts`, scratch `tmp_*.py`/`_fps_page.html`.
- **OpenCode config:** `~/.config/opencode/opencode.json` (MCP blender), `opencode.jsonc` (plugins ponytail/impeccable), `cli.json`. Coding model in use: `opencode/beam-free` (confirmed via `opencode models`). Default `opencode run` model is `opencode/gemini-4-carbon` which currently returns `provider.quota` 402 — **must pass `--model opencode/beam-free` explicitly**.
- **Project scripts (`package.json`):** `dev` (tsx server.ts), `build` (vite + esbuild), `lint` (tsc --noEmit), `test` (tsx --test --test-force-exit tests/*.test.ts), `electron`, `dist`. No ESLint/Prettier configured. No CI workflows (`.github/` absent).
- **Python:** `desktop_agent/requirements.txt` (FastAPI + uvicorn + many deps); no test files for Python (confirmed risk R5).
- **OpenCode storage:** `~/.local/share/opencode/opencode.db` (SQLite), sessions exportable via `opencode session export <id>` (JSON with `info.outcome`: `failed`/success).

---

## 2. Supported OpenCode integration options

**Confirmed (tested this session):**
- `opencode run --model <provider/model> --format json "<prompt>"` runs a one-shot session and streams **JSONL events** (`step_start`, `text`, `step_finish`, `error`, …) to stdout, each carrying `sessionID`. Exit code observed `0` even on provider failure, so **exit code is NOT a reliable success signal**.
- Session outcome must be determined by parsing the stream for `error` events / `step_finish.reason`, or by `opencode session export <id>` → `info.outcome` (`failed` vs success) and `finish`.
- Sessions persist in `opencode.db`; `opencode session list` / `export <id>` / `import` allow persisting and resuming session IDs. `--session <id>` continues an existing session; `--continue` continues the last.
- `--worktree[=name]` creates a git worktree for an isolated session (confirmed flag).
- `--auto` auto-approves permissions not explicitly denied.
- `opencode serve` starts the v2 API server; `opencode api` can call it.
- Model selection is explicit via `--model provider/model` (e.g. `opencode/beam-free`).

**Assumptions (unverified):**
- Whether `opencode run` returns non-zero on hard failures (not observed; treat as unreliable).
- Exact event schema stability across versions (assumption: parse defensively).
- Whether session IDs can be resumed across process restarts reliably (likely, via db, but not tested here).

**Recommendation:** drive OpenCode via `opencode run --format json`, capture stdout JSONL, detect completion by process exit + absence of `error` events + `step_finish.reason === "stop"`, and cross-check with `opencode session export` outcome. Persist session IDs for resume. Use `--worktree` for isolation when mutating the repo.

---

## 3. Recommended architecture

- **Controller** (Node/TS, run via `tsx` or a small script) orchestrates batches: reads `.autopilot/tasks.json`, picks up to 3 tasks, builds a prompt, invokes `opencode run --model opencode/beam-free --format json`, captures JSONL + exit, then runs quality gates, then (optionally) a reviewer session.
- **Reuse existing infrastructure:** `agent/task-manager.ts` lifecycle (queued/running/completed/failed/aborted), `agent/loop.ts` planning/execution, `execution/permission-service.ts`, `tools/desktop-*`, tests. Do not duplicate managers.
- **State:** atomic JSON files under `.autopilot/` (see §5). No SQLite initially (requirements don't justify it; single controller, small state).
- **Git:** work on a dedicated branch `autopilot/dev` (or a worktree via `opencode run --worktree` / `git worktree`) to avoid clobbering `main` and the user's working tree. Never push without approval.

---

## 4. Proposed directory structure

```
.autopilot/
  state.json          # controller state (version, current batch, status)
  tasks.json          # task queue + status
  batches.json        # batch history
  events.jsonl        # append-only event journal
  locks/              # controller lock file (flock/pid)
  reports/            # per-task reports + review verdicts
  .gitignore          # (optional) ignore runtime state, or commit for audit
```

Keep it minimal; add files only when needed.

---

## 5. Persistent state design

- **Atomic writes:** write to `.tmp` then `rename` (atomic on same filesystem). Version field in every file (`schemaVersion`).
- **tasks.json:** `{ id, title, status: not_started|in_progress|blocked|implemented|verified, dependencies, files, tests, ... }`.
- **batches.json:** batch id, task ids, start/end, result.
- **events.jsonl:** append-only `{ ts, type, taskId, data }`.
- **Recovery after restart:** on startup, read state; if a batch was `in_progress`, mark its tasks `blocked` (or resume) and require human confirmation before continuing; never silently assume completion.
- **Controller lock:** a pid file in `.autopilot/locks/`; refuse to start if a live controller holds it (stale lock detection via pid liveness).
- **JSON vs SQLite:** JSON is sufficient for ≤3 tasks/batch, single controller, infrequent writes. SQLite (already a dependency via sql.js) would help for concurrent writers, large history, or complex queries — defer until needed. Recommend JSON first, with a documented migration path.

---

## 6. Verification pipeline

Use the project's actual scripts (confirmed):
1. `npm run lint` (tsc --noEmit) — must pass.
2. `npm test` (tsx --test) — must pass (currently 124/124).
3. Python: `python -m py_compile desktop_agent/*.py` + import smoke (`python -c "import desktop_agent.main"`).
4. `npm run build` (vite + esbuild) — must pass.
5. Capture exit codes and stdout/stderr to `.autopilot/reports/<task>.log`.
6. Optional: `npm ci --dry-run` for lockfile sanity.

A task is `verified` only when all applicable checks pass and evidence is recorded.

---

## 7. Reviewer workflow

- Spawn a **second, independent** `opencode run --model opencode/beam-free` session with a reviewer prompt that receives: the git diff (`git diff` / `git diff --stat`), the task acceptance criteria, and `IMPLEMENTATION_STATUS.md`.
- The reviewer must not trust the implementer's report; it re-runs checks and inspects the diff for unrelated edits, security weakening, missing tests, dead code.
- Verdict: approve / request changes / block. Record in `.autopilot/reports/<task>-review.md`.
- Use `--worktree` or a separate clone so reviewer and implementer don't share working-tree state.

---

## 8. Failure and recovery strategy

- If `opencode run` emits an `error` event or session outcome is `failed`: mark task `blocked`, record error, do not retry blindly; surface to user.
- If quality gates fail: task stays `implemented` (not `verified`), record failing command + output.
- If controller crashes: state file remains; on restart, detect in-progress batch and require confirmation before resuming.
- Never auto-push or auto-merge; pushes require explicit user approval.
- Preserve all uncommitted user changes (stash or worktree) before any automated edit.

---

## 9. Security boundaries

- Autopilot must not weaken permissions, bypass `DefaultPermissionService`, or auto-approve destructive actions.
- Must not commit/push without explicit approval.
- Must not modify secrets, `.env`, or personal data.
- Must not delete user files or scratch files without confirmation.
- Model output is untrusted; validate plans before execution (reuse `agent/plan-validator.ts`).
- Keep `contextIsolation`/sandbox as-is.

---

## 10. Implementation tasks for Autopilot Phase A

1. **A-0 Baseline capture (read-only):** record branch/commit, git status, test/build results into `.autopilot/state.json`. (No code changes.)
2. **A-1 Controller skeleton:** CLI entry (`autopilot run --batch-size 3`) that reads `tasks.json`, creates a branch/worktree, and writes atomic state. No implementation yet.
3. **A-2 Task executor adapter:** invoke `opencode run --model opencode/beam-free --format json`, stream JSONL to a log, parse sessionID/outcome, persist.
4. **A-3 Quality-gate runner:** run lint/tests/py_compile/build, capture exit codes + logs, mark verified only on pass.
5. **A-4 Reviewer invocation:** spawn second session with diff + criteria; record verdict.
6. **A-5 Recovery & locking:** controller lock file, restart recovery, stale-lock detection.

Each task ≤ one subsystem, with tests where feasible.

---

## 11. Risks, limitations, unresolved questions

- **Quota:** default model `gemini-4-carbon` currently returns 402; must use `opencode/beam-free` explicitly. Beam Free limits (context window, rate) are not documented here — **(unverified)**; keep prompts small.
- **Exit code unreliability:** `opencode run` exited 0 on a provider failure; must parse JSONL/outcome, not exit code.
- **Uncommitted P1-6 work** currently in the tree must be preserved; autopilot must stash or use a worktree.
- **No Python tests** exist; py_compile + import smoke are the only automated Python checks.
- **No CI** exists; quality gates are local only.
- Whether `opencode run --worktree` shares the same git objects and how it handles the dirty working tree is **(unverified)** — test in a disposable worktree first.
- Whether the reviewer session can be invoked non-interactively with a long prompt (context limits) is **(unverified)**.
- The Addy app's own `agent/task-manager.ts` is in-memory only; autopilot state persistence is separate and must not be conflated with the app's task engine.

---

**Stop: discovery only. No implementation performed. Awaiting review.**
