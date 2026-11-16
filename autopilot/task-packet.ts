import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import type { AutopilotTask } from './types';

export interface TaskPacket {
  taskId: string;
  title: string;
  objective: string;
  scope: string[];
  prohibitedChanges: string[];
  acceptanceCriteria: string[];
  requiredTests: string[];
  baseCommit: string;
  workingTree: { modified: string[]; untracked: string[] };
  allowedPaths: string[];
  timeoutMs: number;
  maxRepairAttempts: number;
}

function git(cmd: string, root: string): string {
  try { return execSync(`git ${cmd}`, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return ''; }
}

export function buildTaskPacket(task: AutopilotTask, root: string): TaskPacket {
  const baseCommit = git('rev-parse HEAD', root);
  const modified = git('diff --name-only', root).split(/\r?\n/).filter(Boolean);
  const untracked = git('ls-files --others --exclude-standard', root).split(/\r?\n/).filter(Boolean);
  return {
    taskId: task.id,
    title: task.title,
    objective: task.notes || task.title,
    scope: task.files || [],
    prohibitedChanges: ['Existing Addy application agent', 'Desktop permission system', 'User secrets', 'Unrelated files'],
    acceptanceCriteria: [],
    requiredTests: task.tests || [],
    baseCommit,
    workingTree: { modified, untracked },
    allowedPaths: task.files || [],
    timeoutMs: 300000,
    maxRepairAttempts: 2,
  };
}

export function renderTaskPrompt(packet: TaskPacket): string {
  return [
    `Task ID: ${packet.taskId}`,
    `Title: ${packet.title}`,
    `Objective: ${packet.objective}`,
    `Scope (allowed paths): ${packet.scope.join(', ') || '(none specified)'}`,
    `Prohibited changes: ${packet.prohibitedChanges.join('; ')}`,
    `Required tests: ${packet.requiredTests.join(', ') || '(none specified)'}`,
    `Base commit: ${packet.baseCommit}`,
    `Working tree modified: ${packet.workingTree.modified.join(', ') || '(none)'}`,
    `Working tree untracked: ${packet.workingTree.untracked.join(', ') || '(none)'}`,
    '',
    'Implement the smallest complete change that satisfies the task. Do not expand scope. Run the project quality gates. Do not commit or push.',
  ].join('\n');
}
