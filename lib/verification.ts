// Phase 5: evidence-based verification pipeline.
// Gathers evidence from step results and classifies completion honestly.
export type CompletionStatus = 'completed' | 'partial' | 'blocked' | 'failed' | 'uncertain';

export interface StepEvidence {
  stepIndex: number;
  tool: string;
  success: boolean;
  error?: string;
  hasResult: boolean;
}

export interface VerificationEvidence {
  goal: string;
  totalSteps: number;
  completedSteps: number;
  failedSteps: number;
  stepEvidence: StepEvidence[];
  missingDeliverables: string[];
}

export interface VerificationResult {
  status: CompletionStatus;
  evidence: VerificationEvidence;
  summary: string;
}

export interface DeterministicCheck {
  type: 'file_exists' | 'test_passed' | 'tool_output_contains';
  target: string;
  passed: boolean;
  detail?: string;
}

export function runDeterministicChecks(checks: DeterministicCheck[]): { allPassed: boolean; failed: DeterministicCheck[] } {
  const failed = checks.filter((c) => !c.passed);
  return { allPassed: failed.length === 0, failed };
}

export function gatherEvidence(
  goal: string,
  steps: Array<{ tool: string; args: Record<string, unknown> }>,
  results: Array<{ success: boolean; error?: string; data?: unknown }>,
  deterministicChecks: DeterministicCheck[] = []
): VerificationEvidence {
  const stepEvidence: StepEvidence[] = steps.map((s, i) => {
    const r = results[i];
    return {
      stepIndex: i,
      tool: s.tool,
      success: !!(r && r.success),
      error: r?.error,
      hasResult: r?.data !== undefined && r?.data !== null,
    };
  });
  const completedSteps = stepEvidence.filter((e) => e.success).length;
  const failedSteps = stepEvidence.filter((e) => !e.success).length;
  const missingDeliverables = deterministicChecks.filter((c) => !c.passed).map((c) => c.target);
  return {
    goal,
    totalSteps: steps.length,
    completedSteps,
    failedSteps,
    stepEvidence,
    missingDeliverables,
  };
}

export function classifyCompletion(evidence: VerificationEvidence): CompletionStatus {
  if (evidence.totalSteps === 0 && evidence.missingDeliverables.length === 0) return 'uncertain';
  if (evidence.missingDeliverables.length > 0) return 'partial';
  if (evidence.failedSteps === 0 && evidence.completedSteps === evidence.totalSteps && evidence.totalSteps > 0) return 'completed';
  if (evidence.completedSteps === 0) return 'failed';
  if (evidence.failedSteps > 0 && evidence.completedSteps > 0) return 'partial';
  return 'uncertain';
}

export function verify(goal: string, steps: Array<{ tool: string; args: Record<string, unknown> }>, results: Array<{ success: boolean; error?: string; data?: unknown }>, deterministicChecks: DeterministicCheck[] = []): VerificationResult {
  const evidence = gatherEvidence(goal, steps, results, deterministicChecks);
  const status = classifyCompletion(evidence);
  const summary = `Goal: ${goal}. Steps: ${evidence.completedSteps}/${evidence.totalSteps} completed, ${evidence.failedSteps} failed, ${evidence.missingDeliverables.length} missing deliverables. Status: ${status}.`;
  return { status, evidence, summary };
}