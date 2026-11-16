/**
 * P1-5: Desktop / browser / resource execution locks.
 *
 * Serialises access to shared, non-reentrant resources so two tasks cannot
 * drive the same desktop input stream, browser session, or file concurrently.
 * Independent (non-locking) operations remain fully concurrent.
 *
 * Design (deadlock avoidance): a single call acquires AT MOST ONE lock, chosen
 * by `lockKeyFor`. Locks are never nested, so no lock ordering is required and
 * no deadlock is possible. Each lock is a FIFO mutex with a bounded
 * acquisition timeout and AbortSignal support for cancellation while waiting.
 */
export type LockKey = string;

export interface AcquireOptions {
  /** Max ms to wait for the lock. Default 30000. */
  timeoutMs?: number;
  /** Abort while waiting (e.g. task cancellation). */
  signal?: AbortSignal;
}

interface Waiter {
  resolve: (release: () => void) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
  signal?: AbortSignal;
  onAbort?: () => void;
  settled: boolean;
}

class Mutex {
  private held = false;
  private queue: Waiter[] = [];

  acquire(opts: AcquireOptions = {}): Promise<() => void> {
    const timeoutMs = opts.timeoutMs ?? 30000;
    return new Promise<() => void>((resolve, reject) => {
      const waiter: Waiter = {
        resolve,
        reject,
        timer: setTimeout(() => {
          if (waiter.settled) return;
          waiter.settled = true;
          this.remove(waiter);
          if (waiter.onAbort && waiter.signal) waiter.signal.removeEventListener('abort', waiter.onAbort);
          reject(new Error(`Lock acquisition timed out after ${timeoutMs}ms`));
        }, timeoutMs),
        signal: opts.signal,
        settled: false,
      };

      const tryGrant = () => {
        if (this.held) return false;
        this.held = true;
        waiter.settled = true;
        clearTimeout(waiter.timer);
        if (waiter.onAbort && waiter.signal) waiter.signal.removeEventListener('abort', waiter.onAbort);
        resolve(this.makeRelease());
        return true;
      };

      if (tryGrant()) return;

      if (opts.signal) {
        const onAbort = () => {
          if (waiter.settled) return;
          waiter.settled = true;
          clearTimeout(waiter.timer);
          this.remove(waiter);
          opts.signal!.removeEventListener('abort', onAbort);
          reject(new Error('Lock acquisition cancelled'));
        };
        waiter.onAbort = onAbort;
        if (opts.signal.aborted) {
          onAbort();
          return;
        }
        opts.signal.addEventListener('abort', onAbort, { once: true });
      }

      this.queue.push(waiter);
    });
  }

  private remove(w: Waiter) {
    this.queue = this.queue.filter((x) => x !== w);
  }

  private makeRelease(): () => void {
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.held = false;
      this.grantNext();
    };
  }

  private grantNext() {
    while (this.queue.length > 0) {
      const w = this.queue.shift()!;
      if (w.settled) continue;
      if (w.signal?.aborted) {
        w.settled = true;
        clearTimeout(w.timer);
        if (w.onAbort && w.signal) w.signal.removeEventListener('abort', w.onAbort);
        w.reject(new Error('Lock acquisition cancelled'));
        continue;
      }
      this.held = true;
      w.settled = true;
      clearTimeout(w.timer);
      if (w.onAbort && w.signal) w.signal.removeEventListener('abort', w.onAbort);
      w.resolve(this.makeRelease());
      return;
    }
  }

  get isLocked(): boolean {
    return this.held;
  }

  get waitingCount(): number {
    return this.queue.length;
  }
}

export class DesktopLockManager {
  private mutexes = new Map<LockKey, Mutex>();

  private mutexFor(key: LockKey): Mutex {
    let m = this.mutexes.get(key);
    if (!m) {
      m = new Mutex();
      this.mutexes.set(key, m);
    }
    return m;
  }

  /** Acquire a single named lock. Caller MUST call the returned release() in a finally. */
  async acquire(key: LockKey, opts: AcquireOptions = {}): Promise<() => void> {
    return this.mutexFor(key).acquire(opts);
  }

  /** Run fn while holding the named lock; releases in finally even on throw. */
  async withLock<T>(key: LockKey, fn: () => Promise<T>, opts: AcquireOptions = {}): Promise<T> {
    const release = await this.acquire(key, opts);
    try {
      return await fn();
    } finally {
      release();
    }
  }

  /** Status for observability / "waiting for resource" surfaces. */
  status(): Array<{ key: LockKey; locked: boolean; waiting: number }> {
    return [...this.mutexes.entries()].map(([key, m]) => ({
      key,
      locked: m.isLocked,
      waiting: m.waitingCount,
    }));
  }
}

// Singleton used by the server / callDesktopAgent.
export const desktopLockManager = new DesktopLockManager();
