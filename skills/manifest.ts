// Phase 4 (Skills 2.0): skill manifest format + validation.
export interface SkillManifest {
  id: string;
  version: string;
  name: string;
  description: string;
  instructions: string;
  requiredTools: string[];
  requiredPermissions: string[];
  inputSchema?: Record<string, unknown>;
  outputSchema?: Record<string, unknown>;
  preconditions?: string[];
  expectedArtifacts?: string[];
  verificationProcedure?: string;
  supportsCancellation?: boolean;
  supportsResumability?: boolean;
}

export interface ManifestValidationResult {
  ok: boolean;
  errors: string[];
}

const ID_RE = /^[a-z][a-z0-9-]*$/;
const VERSION_RE = /^\d+\.\d+\.\d+$/;

export function validateManifest(m: unknown): ManifestValidationResult {
  const errors: string[] = [];
  if (!m || typeof m !== 'object') return { ok: false, errors: ['manifest must be an object'] };
  const o = m as Record<string, unknown>;
  if (typeof o.id !== 'string' || !ID_RE.test(o.id)) errors.push('id must be lowercase kebab-case');
  if (typeof o.version !== 'string' || !VERSION_RE.test(o.version)) errors.push('version must be semver (x.y.z)');
  if (typeof o.name !== 'string' || !o.name) errors.push('name required');
  if (typeof o.description !== 'string') errors.push('description required');
  if (typeof o.instructions !== 'string' || !o.instructions) errors.push('instructions required');
  if (!Array.isArray(o.requiredTools)) errors.push('requiredTools must be array');
  else if (!o.requiredTools.every((x) => typeof x === 'string')) errors.push('requiredTools entries must be strings');
  if (!Array.isArray(o.requiredPermissions)) errors.push('requiredPermissions must be array');
  else if (!o.requiredPermissions.every((x) => typeof x === 'string')) errors.push('requiredPermissions entries must be strings');
  if (o.inputSchema !== undefined && (typeof o.inputSchema !== 'object' || o.inputSchema === null)) errors.push('inputSchema must be object');
  if (o.outputSchema !== undefined && (typeof o.outputSchema !== 'object' || o.outputSchema === null)) errors.push('outputSchema must be object');
  return { ok: errors.length === 0, errors };
}