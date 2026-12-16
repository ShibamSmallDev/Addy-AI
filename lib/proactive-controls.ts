// Phase 6: proactive intelligence controls (backend, testable).
export interface ProactiveConfig {
  enabled: boolean;
  quietHoursStart: number; // 0-23
  quietHoursEnd: number;   // 0-23
  cooldowns: Record<string, number>; // category -> ms
  dismissed: Set<string>;
  globalPause: boolean;
}

export function defaultProactiveConfig(): ProactiveConfig {
  return { enabled: true, quietHoursStart: 22, quietHoursEnd: 7, cooldowns: {}, dismissed: new Set(), globalPause: false };
}

export function isQuietHours(cfg: ProactiveConfig, hour: number): boolean {
  if (cfg.quietHoursStart === cfg.quietHoursEnd) return false; // no quiet hours
  const s = cfg.quietHoursStart, e = cfg.quietHoursEnd;
  if (s < e) return hour >= s && hour < e;
  // wraps midnight
  return hour >= s || hour < e;
}

export function canSpeak(cfg: ProactiveConfig, category: string, now: number, lastSpoken: Record<string, number>): { ok: boolean; reason?: string } {
  if (!cfg.enabled) return { ok: false, reason: 'disabled' };
  if (cfg.globalPause) return { ok: false, reason: 'global pause' };
  if (isQuietHours(cfg, new Date(now).getHours())) return { ok: false, reason: 'quiet hours' };
  if (cfg.dismissed.has(category)) return { ok: false, reason: 'dismissed' };
  const cooldown = cfg.cooldowns[category] || 0;
  const last = lastSpoken[category] || 0;
  if (now - last < cooldown) return { ok: false, reason: 'cooldown' };
  return { ok: true };
}

export function dismiss(cfg: ProactiveConfig, category: string): void { cfg.dismissed.add(category); }
export function pause(cfg: ProactiveConfig): void { cfg.globalPause = true; }
export function resume(cfg: ProactiveConfig): void { cfg.globalPause = false; }