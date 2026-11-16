import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { stateDir, ensureDir, atomicWriteJson } from './state';
import type { BaselineReport } from './types';

function run(cmd: string): string {
  try { return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return 'unavailable'; }
}

function git(cmd: string, root: string): string {
  try { return execSync(`git ${cmd}`, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return 'unavailable'; }
}

export function captureBaseline(root = process.cwd()): BaselineReport {
  const dir = stateDir(root);
  ensureDir(dir);

  const branch = git('rev-parse --abbrev-ref HEAD', root);
  const head = git('rev-parse HEAD', root);
  const modified = git('diff --name-only', root).split(/\r?\n/).filter(Boolean);
  const untracked = git('ls-files --others --exclude-standard', root).split(/\r?\n/).filter(Boolean);

  const pkgPath = path.join(root, 'package.json');
  const pkg = fs.existsSync(pkgPath) ? JSON.parse(fs.readFileSync(pkgPath, 'utf8')) : { scripts: {} };

  const report: BaselineReport = {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    repository: { root, branch, head },
    workingTree: { modified, untracked },
    versions: {
      node: run('node --version'),
      npm: run('npm --version'),
      python: run('python --version'),
      opencode: run('opencode --version'),
    },
    model: { coding: 'opencode/beam-free' },
    scripts: pkg.scripts || {},
    verificationCommands: [
      'npm run lint',
      'npm test',
      'python -m py_compile desktop_agent/main.py desktop_agent/operations.py',
      'npm run build',
    ],
    documents: ['ADDY_AI_Complete_Implementation_Roadmap.md', 'MIMO_V2_6_FLASH_ADDY_AI_AGENT_PLAYBOOK.md', 'IMPLEMENTATION_STATUS.md', 'AUTOPILOT_DISCOVERY.md'],
  };

  atomicWriteJson(path.join(dir, 'baseline.json'), report);
  return report;
}
