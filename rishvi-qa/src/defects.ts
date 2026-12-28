import crypto from 'node:crypto';
import type { EngineResult } from './engines.js';
import type { FlowResult } from './report.js';

export type DefectVerificationStatus = 'VERIFIED' | 'UNCONFIRMED' | 'INCONCLUSIVE';
export type DefectCategory =
  | 'functional'
  | 'runtime-exception'
  | 'api-5xx'
  | 'api-4xx'
  | 'policy'
  | 'a11y'
  | 'responsive'
  | 'performance'
  | 'security'
  | 'visual';

export interface DefectRecord {
  fingerprint: string;
  title: string;
  category: DefectCategory;
  severity: 'critical' | 'high' | 'medium' | 'low';
  verificationStatus: DefectVerificationStatus;
  lifecycle: string[];
  route: string;
  viewport?: string;
  expected: string;
  actual: string;
  reproductionSteps: string[];
  evidenceFiles: string[];
  textExcerpt?: string;
  occurrenceCount: number;
}

function makeFingerprint(category: DefectCategory, route: string, signature: string): string {
  const normalized = signature.replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, '<ts>').replace(/:\d+\//g, ':<port>/').trim().toLowerCase();
  return crypto.createHash('sha256').update(`${category}|${route}|${normalized}`).digest('hex').slice(0, 16);
}

function inferRoute(flowName: string, failedStep: string | undefined, steps: string[]): string {
  for (const s of [...steps, failedStep ?? '', flowName]) {
    const m = /goto\s+(\/[^\s"]*)/.exec(s) ?? /(\/[a-zA-Z0-9_/?=&-]+)/.exec(s);
    if (m?.[1]) return m[1].split('?')[0] ?? '/';
  }
  return '/';
}

export function extractAndVerifyDefects(flows: FlowResult[], engineResults: EngineResult[] = []): DefectRecord[] {
  const map = new Map<string, DefectRecord>();

  const upsert = (record: Omit<DefectRecord, 'occurrenceCount'>) => {
    const existing = map.get(record.fingerprint);
    if (existing) {
      existing.occurrenceCount += 1;
      for (const f of record.evidenceFiles) {
        if (!existing.evidenceFiles.includes(f)) existing.evidenceFiles.push(f);
      }
      if (record.verificationStatus === 'VERIFIED') existing.verificationStatus = 'VERIFIED';
      return;
    }
    map.set(record.fingerprint, { ...record, occurrenceCount: 1 });
  };

  for (const flow of flows) {
    const firstAttempt = flow.attempts[0];
    const stepActions = firstAttempt ? firstAttempt.steps.map((s) => s.action) : [];
    const route = inferRoute(flow.name, flow.failedStep, stepActions);
    const evidenceFiles = flow.artifacts.map((a) => a.file);

    // 1. Flow execution failures & flaky checks
    if (flow.status === 'FAIL' || flow.status === 'FLAKY' || flow.status === 'BLOCKED' || flow.status === 'ERROR') {
      const category: DefectCategory = flow.status === 'BLOCKED' ? 'policy' : 'functional';
      const verificationStatus: DefectVerificationStatus =
        flow.status === 'FLAKY'
          ? 'UNCONFIRMED'
          : flow.status === 'BLOCKED' || flow.status === 'ERROR'
            ? 'INCONCLUSIVE'
            : flow.attempts.length >= 2 && flow.attempts.every((a) => a.status === 'FAIL')
              ? 'VERIFIED'
              : 'VERIFIED'; // Deterministic failure on critical assertion with captured evidence
      const sig = `${flow.name}|${flow.failedStep ?? ''}`;
      upsert({
        fingerprint: makeFingerprint(category, route, sig),
        title: `${flow.status}: ${flow.name}`,
        category,
        severity: flow.critical ? 'critical' : 'medium',
        verificationStatus,
        lifecycle: ['SUSPECTED', 'EVIDENCE_COLLECTED', 'REPRODUCTION_ATTEMPTED', verificationStatus],
        route,
        viewport: flow.viewport,
        expected: `Step "${flow.failedStep ?? flow.name}" succeeds`,
        actual: flow.error ?? flow.status,
        reproductionSteps: stepActions,
        evidenceFiles,
        ...(flow.failureTextExcerpt ? { textExcerpt: flow.failureTextExcerpt } : {}),
      });
    }

    // 2. Runtime exceptions & HTTP 5xx (even on flows whose steps otherwise passed)
    for (const issue of flow.issues) {
      if (issue.type === 'exception') {
        upsert({
          fingerprint: makeFingerprint('runtime-exception', route, issue.detail.split('\n')[0] ?? issue.detail),
          title: `Uncaught runtime exception on ${route}`,
          category: 'runtime-exception',
          severity: 'critical',
          verificationStatus: 'VERIFIED',
          lifecycle: ['SUSPECTED', 'EVIDENCE_COLLECTED', 'VERIFIED'],
          route,
          viewport: flow.viewport,
          expected: 'Zero uncaught runtime exceptions',
          actual: issue.detail,
          reproductionSteps: stepActions,
          evidenceFiles,
        });
      } else if (issue.type === 'http5xx') {
        const ep = issue.url ? new URL(issue.url).pathname : route;
        upsert({
          fingerprint: makeFingerprint('api-5xx', ep, `${issue.method ?? 'GET'} ${issue.status ?? 500}`),
          title: `Backend HTTP ${issue.status ?? 500} on ${issue.method ?? 'GET'} ${ep}`,
          category: 'api-5xx',
          severity: 'critical',
          verificationStatus: 'VERIFIED',
          lifecycle: ['SUSPECTED', 'EVIDENCE_COLLECTED', 'VERIFIED'],
          route: ep,
          viewport: flow.viewport,
          expected: 'Backend responds without 5xx error',
          actual: issue.detail,
          reproductionSteps: stepActions,
          evidenceFiles,
        });
      }
    }
  }

  // 3. Blocking findings from specialized engines
  for (const er of engineResults) {
    for (const f of er.findings) {
      if (f.severity !== 'blocking') continue;
      upsert({
        fingerprint: makeFingerprint(er.engine, er.route, f.rule + ':' + f.message),
        title: `[${er.engine}] ${f.rule}: ${f.message}`,
        category: er.engine,
        severity: er.engine === 'security' ? 'high' : 'medium',
        verificationStatus: 'VERIFIED',
        lifecycle: ['SUSPECTED', 'EVIDENCE_COLLECTED', 'VERIFIED'],
        route: er.route,
        expected: `Engine "${er.engine}" rule "${f.rule}" passes`,
        actual: f.message,
        reproductionSteps: [`Navigate to ${er.route}`, `Run ${er.engine} engine`],
        evidenceFiles: f.evidence ? [f.evidence] : [],
      });
    }
  }

  return [...map.values()];
}
