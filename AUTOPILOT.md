# Addy-AI Development Autopilot

Minimal controller skeleton (A-0/A-1). Read-only inspection and dry-run task selection only.

## Commands

Run via tsx:

- `npx tsx autopilot/cli.ts init` — initialize `.autopilot/` state directory.
- `npx tsx autopilot/cli.ts inspect` — read-only inspection of state, backlog, batches, lock.
- `npx tsx autopilot/cli.ts baseline` — capture read-only baseline report to `.autopilot/baseline.json`.
- `npx tsx autopilot/cli.ts select --dry-run` — show up to 3 selected tasks without mutating state.
- `npx tsx autopilot/cli.ts select` — plan a batch (planned only; no execution).
- `npx tsx autopilot/cli.ts recover` — mark interrupted state blocked (never assumes completed).

State directory defaults to `.autopilot/` in cwd; override with `AUTOPILOT_STATE_DIR`.

## Safety
- No OpenCode session launching, no code execution, no commits, no pushes.
- Controller lock prevents concurrent instances; stale locks (dead pid) are removed.
- Interrupted batches/tasks are marked `blocked`, never `completed`.
- Atomic JSON writes (tmp + rename). Schema version validated on read.
- Task backlog dependency validation + cycle detection; max 3 tasks per batch.

## Limitations (A-0/A-1 only)
- No task execution, review, or commit automation (A-2+).
- Backlog must be provided as `.autopilot/backlog.json`.
- No SQLite; JSON state.