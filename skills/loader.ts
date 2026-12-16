import fs from 'node:fs';
import path from 'node:path';
import { validateManifest, type SkillManifest } from './manifest';

export interface LoadedSkill {
  manifest: SkillManifest;
  sourcePath: string;
}

export function loadSkillManifests(dir: string): { loaded: LoadedSkill[]; errors: Array<{ file: string; errors: string[] }> } {
  const loaded: LoadedSkill[] = [];
  const errors: Array<{ file: string; errors: string[] }> = [];
  if (!fs.existsSync(dir)) return { loaded, errors };
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
  for (const f of files) {
    const full = path.join(dir, f);
    try {
      const raw = JSON.parse(fs.readFileSync(full, 'utf8'));
      const v = validateManifest(raw);
      if (!v.ok) { errors.push({ file: f, errors: v.errors }); continue; }
      loaded.push({ manifest: raw as SkillManifest, sourcePath: full });
    } catch (e) {
      errors.push({ file: f, errors: [(e as Error).message] });
    }
  }
  return { loaded, errors };
}

export function loadSkillFromMarkdown(filePath: string, id: string, version: string, requiredTools: string[], requiredPermissions: string[]): SkillManifest {
  const instructions = fs.readFileSync(filePath, 'utf8');
  const name = id.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return {
    id,
    version,
    name,
    description: instructions.split('\n').find((l) => l.trim() && !l.startsWith('#'))?.trim() || id,
    instructions,
    requiredTools,
    requiredPermissions,
  };
}