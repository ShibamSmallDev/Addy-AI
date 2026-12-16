// Phase 6: presentation-state abstraction. Decouples avatar/voice from agent reasoning.
export type PresentationState =
  | 'idle' | 'listening' | 'thinking' | 'planning' | 'working'
  | 'waiting_for_permission' | 'speaking' | 'excited' | 'concerned'
  | 'error' | 'success';

export interface PresentationEvent {
  type: string;
  state: PresentationState;
  timestamp: number;
  taskId?: string;
  spokenCue?: string;
}

const STATE_PRIORITY: Record<PresentationState, number> = {
  error: 100, waiting_for_permission: 90, speaking: 80, working: 70,
  planning: 60, thinking: 50, listening: 40, excited: 35, concerned: 30,
  success: 25, idle: 0,
};

export class PresentationStateMachine {
  private current: PresentationState = 'idle';
  private ended = false;
  private listeners: Array<(e: PresentationEvent) => void> = [];

  get state(): PresentationState { return this.current; }

  on(listener: (e: PresentationEvent) => void): () => void {
    this.listeners.push(listener);
    return () => { this.listeners = this.listeners.filter((l) => l !== listener); };
  }

  /** Transition to a new state. Stale events after task end are ignored. */
  transition(next: PresentationState, opts: { taskId?: string; spokenCue?: string; force?: boolean } = {}): boolean {
    if (this.ended && !opts.force) return false;
    // higher-priority states win unless forced
    if (!opts.force && STATE_PRIORITY[next] < STATE_PRIORITY[this.current] && this.current !== 'idle') {
      return false;
    }
    this.current = next;
    if (next === 'success' || next === 'error') this.ended = true;
    const ev: PresentationEvent = { type: 'state_change', state: next, timestamp: Date.now(), taskId: opts.taskId, spokenCue: opts.spokenCue };
    for (const l of this.listeners) {
      try { l(ev); } catch { /* listener errors non-fatal */ }
    }
    return true;
  }

  reset(): void {
    this.ended = false;
    this.current = 'idle';
  }

  isEnded(): boolean { return this.ended; }
}