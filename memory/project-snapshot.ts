// Phase 4 (Memory 2.0): project snapshots and "Continue project" workflow.
import fs from 'node:fs';
import path from 'node:path';

export interface ProjectSnapshot {
  projectPath: string;
  purpose: string;
  architecture: string;
  importantFiles: string[];
  decisions: string[];
  milestones: string[];
  blockers: string[];
  openIssues: string[];
  nextActions: string[];
  lastUpdated: number;
}

export function snapshotPath(projectPath: string, dataDir?: string): string {
  const base = dataDir || process.env.ADDY_DATA_DIR || process.cwd();
  const safe = projectPath.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 80);
  return path.join(base, 'project_snapshots', `${safe}.json`);
}

export function createProjectSnapshot(input: Omit<ProjectSnapshot, 'lastUpdated'> & { lastUpdated?: number }): ProjectSnapshot {
  const snap: ProjectSnapshot = { ...input, lastUpdated: input.lastUpdated || Date.now() };
  const p = snapshotPath(snap.projectPath);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(snap, null, 2), 'utf8');
  return snap;
}

export function loadProjectSnapshot(projectPath: string, dataDir?: string): ProjectSnapshot | null {
  const p = snapshotPath(projectPath, dataDir);
  if (!fs.existsSync(p)) return null;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8')) as ProjectSnapshot;
  } catch {
    return null;
  }
}

export function continueProject(projectPath: string, dataDir?: string): { snapshot: ProjectSnapshot | null; proposedNextAction: string } {
  const snap = loadProjectSnapshot(projectPath, dataDir);
  if (!snap) {
    return { snapshot: null, proposedNextAction: 'No snapshot found. Create one by summarizing the project.' };
  }
  const next = snap.nextActions.length > 0 ? snap.nextActions[0] : 'Review open issues and propose next step.';
  return { snapshot: snap, proposedNextAction: next };
}
