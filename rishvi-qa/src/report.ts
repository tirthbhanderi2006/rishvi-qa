import fs from 'node:fs';
import path from 'node:path';
import type { ExpectedResponseRule, ViewportName } from './spec.js';
import type { Redactor } from './redact.js';

export type Verdict = 'PASS' | 'PARTIAL' | 'FAIL' | 'BLOCKED' | 'ERROR';
export type FlowStatus = 'PASS' | 'FAIL' | 'FLAKY' | 'BLOCKED' | 'ERROR';
export type IssueSeverity = 'blocking' | 'warning' | 'expected';
export type IssueType =
  | 'exception'
  | 'console'
  | 'http5xx'
  | 'http4xx'
  | 'http4xx_static'
  | 'network'
  | 'ui'
  | 'policy';

export interface IssueRecord {
  type: IssueType;
  severity: IssueSeverity;
  detail: string;
  method?: string;
  url?: string;
  status?: number;
  resourceType?: string;
}

export interface StepTrace {
  index: number;
  action: string;
  status: 'PASS' | 'FAIL' | 'BLOCKED' | 'ERROR';
  durationMs: number;
  error?: string;
}

export interface ArtifactRecord {
  id: string;
  kind: 'screenshot' | 'failure-screenshot';
  flow: string;
  viewport: ViewportName;
  attempt: number;
  file: string;
}

export interface AttemptResult {
  attempt: number;
  status: FlowStatus;
  failedStep?: string;
  error?: string;
  durationMs: number;
  steps: StepTrace[];
  issues: IssueRecord[];
  screenshot?: string;
  failureScreenshot?: string;
  failureTextExcerpt?: string;
}

export interface FlowResult {
  id: string;
  name: string;
  viewport: ViewportName;
  critical: boolean;
  status: FlowStatus;
  failedStep?: string;
  error?: string;
  failureTextExcerpt?: string;
  attempts: AttemptResult[];
  issues: IssueRecord[];
  artifacts: ArtifactRecord[];
}

export interface QaReport {
  schemaVersion: '1.0';
  verdict: Verdict;
  exitCode: 0 | 1 | 2 | 3;
  baseUrl: string;
  timestamp: string;
  durationMs: number;
  browser?: string;
  reason?: string;
  summary: {
    totalRuns: number;
    passed: number;
    failed: number;
    flaky: number;
    blocked: number;
    errored: number;
  };
  flows: FlowResult[];
  artifacts: ArtifactRecord[];
  notTested: string[];
}

export const DEFAULT_NOT_TESTED = [
  'Flows or features not included in the spec',
  'Visual baseline diffing',
  'Full WCAG accessibility conformance',
  'Performance budgets and load testing',
  'Security penetration testing',
  'Firefox, Safari, and real mobile devices',
  'Screenshot binary content is not text-redacted',
];

export function matchExpectedResponse(
  rules: ExpectedResponseRule[],
  method: string,
  responseUrl: string,
  status: number,
  baseUrl: string,
): boolean {
  // HTTP 5xx is never excludable
  if (status >= 500) return false;
  let actualPath: string;
  try {
    actualPath = new URL(responseUrl).pathname;
  } catch {
    return false;
  }
  const upper = method.toUpperCase();
  return rules.some((rule) => {
    if (rule.status !== status) return false;
    if (rule.method.toUpperCase() !== upper) return false;
    let rulePath: string;
    try {
      rulePath = rule.url.startsWith('/') ? new URL(rule.url, baseUrl).pathname : new URL(rule.url).pathname;
    } catch {
      return false;
    }
    return actualPath === rulePath;
  });
}

export function classifyHttpIssue(params: {
  method: string;
  url: string;
  status: number;
  resourceType: string;
  expectedResponses: ExpectedResponseRule[];
  baseUrl: string;
}): IssueRecord | null {
  const { method, url, status, resourceType, expectedResponses, baseUrl } = params;
  if (status < 400) return null;

  const isApi = resourceType === 'XHR' || resourceType === 'Fetch';
  const detail = `${method.toUpperCase()} ${status} ${url}`;

  if (status >= 500) {
    return { type: 'http5xx', severity: 'blocking', detail, method, url, status, resourceType };
  }

  // 4xx
  if (matchExpectedResponse(expectedResponses, method, url, status, baseUrl)) {
    return { type: 'http4xx', severity: 'expected', detail, method, url, status, resourceType };
  }
  if (isApi) {
    return { type: 'http4xx', severity: 'warning', detail, method, url, status, resourceType };
  }
  return { type: 'http4xx_static', severity: 'warning', detail, method, url, status, resourceType };
}

export function computeVerdict(
  flows: FlowResult[],
  runLevel?: { verdict: 'ERROR' | 'BLOCKED'; reason: string },
): { verdict: Verdict; exitCode: 0 | 1 | 2 | 3 } {
  if (runLevel?.verdict === 'ERROR') return { verdict: 'ERROR', exitCode: 3 };
  if (runLevel?.verdict === 'BLOCKED') return { verdict: 'BLOCKED', exitCode: 2 };
  if (flows.some((f) => f.status === 'ERROR')) return { verdict: 'ERROR', exitCode: 3 };
  if (flows.some((f) => f.status === 'BLOCKED')) return { verdict: 'BLOCKED', exitCode: 2 };

  const hasFail = flows.some((f) => {
    if (f.critical && (f.status === 'FAIL' || f.status === 'FLAKY')) return true;
    return f.issues.some((i) => i.type === 'exception' || i.type === 'http5xx');
  });
  if (hasFail) return { verdict: 'FAIL', exitCode: 1 };

  const hasPartial = flows.some((f) => {
    if (!f.critical && (f.status === 'FAIL' || f.status === 'FLAKY')) return true;
    // Unexpected API 4xx only (non-API 4xx and UI warnings do not alter verdict)
    return f.issues.some((i) => i.type === 'http4xx' && i.severity !== 'expected');
  });
  if (hasPartial) return { verdict: 'PARTIAL', exitCode: 1 };

  return { verdict: 'PASS', exitCode: 0 };
}

export function buildReport(params: {
  baseUrl: string;
  flows: FlowResult[];
  durationMs: number;
  browser?: string;
  runLevel?: { verdict: 'ERROR' | 'BLOCKED'; reason: string };
  redactor?: Redactor;
  timestamp?: string;
}): QaReport {
  const { baseUrl, durationMs, browser, runLevel, redactor } = params;
  const redact = (obj: QaReport): QaReport => (redactor ? redactor.redactJson(obj) : obj);

  const flows = params.flows;
  const { verdict, exitCode } = computeVerdict(flows, runLevel);
  const artifacts = flows.flatMap((f) => f.artifacts);

  const report: QaReport = {
    schemaVersion: '1.0',
    verdict,
    exitCode,
    baseUrl,
    timestamp: params.timestamp ?? new Date().toISOString(),
    durationMs,
    summary: {
      totalRuns: flows.length,
      passed: flows.filter((f) => f.status === 'PASS').length,
      failed: flows.filter((f) => f.status === 'FAIL').length,
      flaky: flows.filter((f) => f.status === 'FLAKY').length,
      blocked: flows.filter((f) => f.status === 'BLOCKED').length,
      errored: flows.filter((f) => f.status === 'ERROR').length,
    },
    flows,
    artifacts,
    notTested: [...DEFAULT_NOT_TESTED],
  };
  if (browser !== undefined) report.browser = browser;
  if (runLevel?.reason !== undefined) report.reason = runLevel.reason;

  return redact(report);
}

export function renderMarkdown(report: QaReport): string {
  const lines: string[] = [
    `# QA report: ${report.verdict}`,
    `${report.baseUrl} · ${report.timestamp} · ${report.durationMs}ms`,
    '',
  ];
  if (report.browser) {
    lines.push(`Browser: ${report.browser}`, '');
  }
  if (report.reason) {
    lines.push(`Reason: ${report.reason}`, '');
  }
  lines.push(
    `${report.summary.passed}/${report.summary.totalRuns} flow runs passed (${report.summary.failed} failed, ${report.summary.flaky} flaky, ${report.summary.blocked} blocked, ${report.summary.errored} error).`,
    '',
  );

  for (const flow of report.flows) {
    lines.push(`## ${flow.status}: ${flow.name} (${flow.viewport}${flow.critical ? ', critical' : ', non-critical'})`);
    if (flow.error) {
      lines.push(`- Failed at \`${flow.failedStep ?? 'unknown'}\`: ${flow.error}`);
    }
    if (flow.failureTextExcerpt) {
      const compact = flow.failureTextExcerpt.replace(/\s+/g, ' ').trim();
      lines.push(`- Page text at failure: "${compact}"`);
    }
    if (flow.attempts.length > 1) {
      lines.push(`- Attempts: ${flow.attempts.length} (${flow.attempts.map((a) => `#${a.attempt}:${a.status}`).join(', ')})`);
    }
    const seen = new Set<string>();
    for (const issue of flow.issues) {
      const label = issue.severity === 'expected' ? `${issue.type} (expected)` : issue.type;
      const line = `- ${label}: ${issue.detail}`;
      if (!seen.has(line)) {
        seen.add(line);
        lines.push(line);
      }
    }
    for (const art of flow.artifacts) {
      const label = art.kind === 'failure-screenshot' ? 'Failure screenshot' : 'Screenshot';
      lines.push(`- ${label} (attempt ${art.attempt}): ${art.file}`);
    }
    lines.push('');
  }

  lines.push('## Not tested');
  for (const item of report.notTested) {
    lines.push(`- ${item}`);
  }
  lines.push('');
  return lines.join('\n');
}

function writeAtomic(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, content, 'utf8');
  fs.renameSync(tmp, filePath);
}

export function writeReportFiles(outDir: string, report: QaReport): { jsonPath: string; mdPath: string } {
  fs.mkdirSync(outDir, { recursive: true });
  const jsonPath = path.join(outDir, 'report.json');
  const mdPath = path.join(outDir, 'report.md');
  writeAtomic(jsonPath, JSON.stringify(report, null, 2) + '\n');
  writeAtomic(mdPath, renderMarkdown(report));
  return { jsonPath, mdPath };
}
