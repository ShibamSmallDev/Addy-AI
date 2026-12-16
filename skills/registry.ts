// Phase 4 (Skills 2.0): skill registry with manifest validation and declared-tool/permission enforcement.
import { validateManifest, type SkillManifest, type ManifestValidationResult } from './manifest';

export interface SkillRegistry {
  register(manifest: SkillManifest): ManifestValidationResult;
  get(id: string): SkillManifest | undefined;
  list(): SkillManifest[];
  validateInvocation(id: string, tool: string): { ok: boolean; reason?: string };
  enable(id: string): void;
  disable(id: string): void;
  isEnabled(id: string): boolean;
}

export function createSkillRegistry(allowedTools: Set<string>): SkillRegistry {
  const manifests = new Map<string, SkillManifest>();
  const enabled = new Set<string>();

  return {
    register(manifest) {
      const v = validateManifest(manifest);
      if (!v.ok) return v;
      if (manifests.has(manifest.id)) return { ok: false, errors: ['duplicate skill id'] };
      // declared tools must be allowed
      for (const t of manifest.requiredTools) {
        if (!allowedTools.has(t)) return { ok: false, errors: [`undeclared/unknown tool: ${t}`] };
      }
      manifests.set(manifest.id, manifest);
      enabled.add(manifest.id);
      return { ok: true, errors: [] };
    },
    get(id) { return manifests.get(id); },
    list() { return [...manifests.values()]; },
    validateInvocation(id, tool) {
      const m = manifests.get(id);
      if (!m) return { ok: false, reason: 'unknown skill' };
      if (!enabled.has(id)) return { ok: false, reason: 'skill disabled' };
      if (!m.requiredTools.includes(tool)) return { ok: false, reason: 'tool not declared by skill' };
      return { ok: true };
    },
    enable(id) { if (manifests.has(id)) enabled.add(id); },
    disable(id) { enabled.delete(id); },
    isEnabled(id) { return enabled.has(id); },
  };
}