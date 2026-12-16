import path from 'path';
import os from 'node:os';
import fs from 'node:fs';
import { classifyAndCheck } from '../tools/terminal';
import {
  PermissionService,
  PermissionRequest,
  PermissionResult,
  PermissionCategory,
  PermissionDecision,
} from './types';

const DEFAULT_POLICY: Record<PermissionCategory, PermissionDecision> = {
  FILE_READ: 'ALLOW',
  FILE_WRITE: 'ASK',
  FILE_DELETE: 'ASK',
  TERMINAL_READ: 'ALLOW',
  TERMINAL_EXECUTE: 'ASK',
  GIT_READ: 'ALLOW',
  GIT_WRITE: 'ASK',
  GIT_PUSH: 'ASK',
  MCP_READ: 'ALLOW',
  MCP_WRITE: 'ASK',
  NETWORK: 'ASK',
  PACKAGE_INSTALL: 'ASK',
  SYSTEM_CHANGE: 'DENY',
  DESKTOP_CONTROL: 'ALLOW',
  BROWSER_NAVIGATE: 'ALLOW',
  BROWSER_FORM_SUBMIT: 'ASK',
  MESSAGE_SEND: 'ASK',
  PURCHASE: 'DENY',
  POWER_ACTION: 'ASK',
};

export class DefaultPermissionService implements PermissionService {
  private trustedWorkspaces: string[] = [];
  private policies: Record<PermissionCategory, PermissionDecision> = { ...DEFAULT_POLICY };
  private approvals = new Map<string, { once: boolean }>();
  private auditLogEntries: Array<{ timestamp: number; category: PermissionCategory; operation: string; resource: string; decision: PermissionDecision; reason?: string }> = [];
  private grantStorePath: string | null = null;

  constructor(trustedWorkspaces: string[] = [], grantStorePath?: string) {
    this.trustedWorkspaces = trustedWorkspaces.map((w) => path.resolve(w));
    if (grantStorePath) {
      this.grantStorePath = grantStorePath;
      this.loadGrants();
    }
  }

  private loadGrants(): void {
    if (!this.grantStorePath) return;
    try {
      if (fs.existsSync(this.grantStorePath)) {
        const raw = fs.readFileSync(this.grantStorePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (const [k, v] of Object.entries(parsed)) {
            this.approvals.set(k, { once: !!(v as any)?.once });
          }
        }
      }
    } catch { /* best-effort */ }
  }

  private saveGrants(): void {
    if (!this.grantStorePath) return;
    try {
      const obj: Record<string, { once: boolean }> = {};
      for (const [k, v] of this.approvals) obj[k] = { once: v.once };
      fs.writeFileSync(this.grantStorePath, JSON.stringify(obj, null, 2), 'utf8');
    } catch { /* best-effort */ }
  }

  getTrustedWorkspaces(): string[] { return [...this.trustedWorkspaces]; }
  addTrustedWorkspace(workspacePath: string): void {
    const resolved = path.resolve(workspacePath);
    if (!this.trustedWorkspaces.includes(resolved)) this.trustedWorkspaces.push(resolved);
  }
  removeTrustedWorkspace(workspacePath: string): void {
    const resolved = path.resolve(workspacePath);
    this.trustedWorkspaces = this.trustedWorkspaces.filter((w) => w !== resolved);
  }
  setPolicy(category: PermissionCategory, decision: PermissionDecision): void {
    this.policies[category] = decision;
  }

  private approvalKey(request: PermissionRequest): string {
    return `${request.category}|${request.operation}|${request.resource}`;
  }
  hasApproval(request: PermissionRequest): boolean {
    return this.approvals.has(this.approvalKey(request));
  }
  grantApproval(request: PermissionRequest, scope: 'once' | 'session' = 'session'): void {
    this.approvals.set(this.approvalKey(request), { once: scope === 'once' });
    this.saveGrants();
  }
  revokeApproval(request: PermissionRequest): void {
    this.approvals.delete(this.approvalKey(request));
    this.saveGrants();
  }
  private consumeApproval(request: PermissionRequest): void {
    const key = this.approvalKey(request);
    const entry = this.approvals.get(key);
    if (entry?.once) this.approvals.delete(key);
  }
  getAuditLog() {
    return [...this.auditLogEntries];
  }

  async checkPermission(request: PermissionRequest): Promise<PermissionResult> {
    const policy = this.policies[request.category];

    let decision: PermissionDecision = policy;
    let reason: string | undefined;

    if (policy === 'DENY') {
      decision = 'DENY';
      reason = `Policy denies ${request.category}`;
    } else if (this.isFileCategory(request.category)) {
      const boundaryCheck = this.checkWorkspaceBoundary(request.resource);
      if (!boundaryCheck.ok) {
        decision = 'DENY';
        reason = boundaryCheck.reason;
      } else if (boundaryCheck.insideTrusted && request.category === 'FILE_READ') {
        decision = 'ALLOW';
        reason = 'Inside trusted workspace';
      }
    }

    if (decision !== 'DENY' && request.category === 'TERMINAL_EXECUTE') {
      const classified = classifyAndCheck(request.operation);
      if (classified.blocked) {
        decision = 'DENY';
        reason = 'Command is on the blocked list';
      } else if (classified.safe && !classified.requiresApproval) {
        decision = 'ALLOW';
        reason = 'Command classified as safe';
      } else {
        decision = 'ASK';
        reason = 'Command requires approval';
      }
    }

    // Approval grant upgrades ASK -> ALLOW (action+target bound).
    if (decision === 'ASK' && this.hasApproval(request)) {
      this.consumeApproval(request);
      decision = 'ALLOW';
      reason = 'Approved for this action and target';
    }

    this.auditLogEntries.push({ timestamp: Date.now(), category: request.category, operation: request.operation, resource: request.resource, decision, reason });

    return { decision, reason };
  }

  private isFileCategory(category: PermissionCategory): boolean {
    return category === 'FILE_READ' || category === 'FILE_WRITE' || category === 'FILE_DELETE';
  }

  private checkWorkspaceBoundary(resource: string): { ok: boolean; insideTrusted: boolean; reason?: string } {
    if (this.trustedWorkspaces.length === 0) {
      return { ok: false, insideTrusted: false, reason: 'No trusted workspaces configured' };
    }
    let resolved: string;
    try {
      const expanded =
        resource === '~'
          ? os.homedir()
          : resource.startsWith('~/') || resource.startsWith('~\\')
          ? path.join(os.homedir(), resource.slice(2))
          : resource;
      resolved = path.resolve(expanded);
    } catch {
      return { ok: false, insideTrusted: false, reason: 'Invalid path' };
    }
    for (const ws of this.trustedWorkspaces) {
      const relative = path.relative(ws, resolved);
      if (relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative))) {
        return { ok: true, insideTrusted: true };
      }
    }
    return { ok: false, insideTrusted: false, reason: `Path escapes trusted workspace: ${resource}` };
  }
}