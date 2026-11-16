export type ReviewVerdict = 'APPROVED' | 'APPROVED_WITH_NOTES' | 'CHANGES_REQUIRED' | 'BLOCKED';

export interface ReviewFinding {
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  file?: string;
  location?: string;
  explanation: string;
}

export interface ReviewResult {
  verdict: ReviewVerdict;
  findings: ReviewFinding[];
  raw: string;
  parseError?: string;
}

const VERDICTS: ReviewVerdict[] = ['APPROVED', 'APPROVED_WITH_NOTES', 'CHANGES_REQUIRED', 'BLOCKED'];

export function parseReviewOutput(raw: string): ReviewResult {
  // Try to find a JSON object in the output
  const match = raw.match(/\{[\s\S]*\}/);
  let parsed: any = null;
  if (match) {
    try { parsed = JSON.parse(match[0]); } catch { parsed = null; }
  }
  if (parsed && typeof parsed.verdict === 'string' && VERDICTS.includes(parsed.verdict as ReviewVerdict)) {
    const findings = Array.isArray(parsed.findings) ? parsed.findings.map((f: any) => ({
      severity: (['CRITICAL','HIGH','MEDIUM','LOW'].includes(f?.severity) ? f.severity : 'MEDIUM') as ReviewFinding['severity'],
      file: typeof f?.file === 'string' ? f.file : undefined,
      location: typeof f?.location === 'string' ? f.location : undefined,
      explanation: typeof f?.explanation === 'string' ? f.explanation : String(f?.explanation ?? ''),
    })) : [];
    return { verdict: parsed.verdict as ReviewVerdict, findings, raw };
  }
  // Fallback: search for verdict keyword
  for (const v of VERDICTS) {
    if (raw.toUpperCase().includes(v)) {
      return { verdict: v, findings: [], raw, parseError: 'verdict inferred from text; findings unavailable' };
    }
  }
  return { verdict: 'BLOCKED', findings: [], raw, parseError: 'no recognizable verdict' };
}

export function buildReviewPrompt(taskId: string, baseCommit: string, diff: string, criteria: string[], gateSummary: string): string {
  return [
    `You are an independent reviewer. Review the implementation of task ${taskId}.`,
    `Base commit: ${baseCommit}`,
    '',
    'Acceptance criteria:',
    ...criteria.map((c) => `- ${c}`),
    '',
    'Quality gate results:',
    gateSummary,
    '',
    'Git diff (full):',
    '```diff',
    diff,
    '```',
    '',
    'Respond with a JSON object: { "verdict": "APPROVED"|"APPROVED_WITH_NOTES"|"CHANGES_REQUIRED"|"BLOCKED", "findings": [{"severity":"...","file":"...","location":"...","explanation":"..."}] }',
    'Do not include any other text outside the JSON.',
  ].join('\n');
}
