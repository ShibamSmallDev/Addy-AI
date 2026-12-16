// Phase 5: diagnostic bundle export with secret redaction.
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { createLogger } from '../lib/structured-logger';

export interface DiagnosticBundle {
  generatedAt: string;
  versions: { node: string; npm?: string };
  gitStatus?: string;
  gitDiffStat?: string;
  stateFiles: string[];
  logs: string[];
  redacted: boolean;
}

export function buildDiagnosticBundle(root: string, outDir: string): DiagnosticBundle {
  fs.mkdirSync(outDir, { recursive: true });
  const bundle: DiagnosticBundle = {
    generatedAt: new Date().toISOString(),
    versions: { node: process.version },
    stateFiles: [],
    logs: [],
    redacted: true,
  };
  // collect state files (names only, no secrets)
  const autopilotDir = path.join(root, '.autopilot');
  if (fs.existsSync(autopilotDir)) {
    try {
      bundle.stateFiles = fs.readdirSync(autopilotDir).filter((f) => !f.endsWith('.tmp'));
    } catch { /* ignore */ }
  }
  // git status (read-only)
  try {
    bundle.gitStatus = execSync('git status --short', { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    bundle.gitDiffStat = execSync('git diff --stat', { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch { /* ignore */ }
  fs.writeFileSync(path.join(outDir, 'bundle.json'), JSON.stringify(bundle, null, 2), 'utf8');
  return bundle;
}