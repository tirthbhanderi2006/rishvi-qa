import crypto from 'node:crypto';
import type { EngineResult } from './engines.js';
import type { FlowResult } from './report.js';

export type DefectVerificationStatus = 'VERIFIED' | 'UNCONFIRMED' | 'INCONCLUSIVE' | 'BLOCKED';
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
  | 'visual'
  | 'network'
  | 'data-integrity'
  | 'localization';

export interface DefectRecord {
  fingerprint: string;
  title: string;
  category: DefectCategory;
  severity: 'critical' | 'high' | 'medium' | 'low';
  confidence: number;
  verificationStatus: DefectVerificationStatus;
  regressionStatus: 'NEW' | 'RECURRING' | 'UNKNOWN';
  lifecycle: string[];
  route: string;
  viewport?: string;
  expected: string;
  actual: string;
  rootCauseEvidence: string[];
  reproductionSteps: string[];
  evidenceFiles: string[];
  textExcerpt?: string;
  occurrenceCount: number;
}

function makeFingerprint(category: DefectCategory, route: string, signature: string): string {
  const normalized = signature
    .replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z/g, '<ts>')
    .replace(/:\d+\//g, ':<port>/')
    .trim()
    .toLowerCase();
  return crypto.createHash('sha256').update(`${category}|${route}|${normalized}`).digest('hex').slice(0, 16);
}

function inferRoute(flowName: string, failedStep: string | undefined, steps: string[]): string {
  for (const s of [...steps, failedStep ?? '', flowName]) {
    const m = /goto\s+(\/[^\s"]*)/.exec(s) ?? /(\/[a-zA-Z0-9_/?=&-]+)/.exec(s);
    if (m?.[1]) return m[1].split('?')[0] ?? '/';
  }
  return '/';
}

export function extractAndVerifyDefects(
  flows: FlowResult[],
  engineResults: EngineResult[] = [],
  previousFingerprints: Set<string> = new Set(),
): DefectRecord[] {
  const map = new Map<string, DefectRecord>();

  const upsert = (record: Omit<DefectRecord, 'occurrenceCount' | 'regressionStatus'>) => {
    const regressionStatus: DefectRecord['regressionStatus'] =
      previousFingerprints.size === 0
        ? 'UNKNOWN'
        : previousFingerprints.has(record.fingerprint)
          ? 'RECURRING'
          : 'NEW';
    const existing = map.get(record.fingerprint);
    if (existing) {
      existing.occurrenceCount += 1;
      for (const f of record.evidenceFiles) {
        if (!existing.evidenceFiles.includes(f)) existing.evidenceFiles.push(f);
      }
      for (const rce of record.rootCauseEvidence) {
        if (!existing.rootCauseEvidence.includes(rce)) existing.rootCauseEvidence.push(rce);
      }
      if (record.verificationStatus === 'VERIFIED') existing.verificationStatus = 'VERIFIED';
      if (record.confidence > existing.confidence) existing.confidence = record.confidence;
      return;
    }
    map.set(record.fingerprint, { ...record, regressionStatus, occurrenceCount: 1 });
  };

  for (const flow of flows) {
    const firstAttempt = flow.attempts[0];
    const stepActions = firstAttempt ? firstAttempt.steps.map((s) => s.action) : [];
    const route = inferRoute(flow.name, flow.failedStep, stepActions);
    const evidenceFiles = flow.artifacts.map((a) => a.file);
    const rootCauseEvidence: string[] = [];
    for (const iss of flow.issues) {
      if (iss.severity === 'blocking' || iss.type === 'network' || iss.type === 'exception') {
        rootCauseEvidence.push(`${iss.type}: ${iss.detail.slice(0, 160)}`);
      }
    }

    if (flow.status === 'FAIL' || flow.status === 'FLAKY' || flow.status === 'BLOCKED' || flow.status === 'ERROR') {
      const category: DefectCategory = flow.status === 'BLOCKED' ? 'policy' : 'functional';
      const verificationStatus: DefectVerificationStatus =
        flow.status === 'BLOCKED'
          ? 'BLOCKED'
          : flow.status === 'FLAKY'
            ? 'UNCONFIRMED'
            : flow.status === 'ERROR'
              ? 'INCONCLUSIVE'
              : 'VERIFIED';
      const confidence =
        verificationStatus === 'VERIFIED'
          ? (flow.attempts.length >= 2 && flow.attempts.every((a) => a.status === 'FAIL') ? 0.98 : 0.85)
          : verificationStatus === 'UNCONFIRMED'
            ? 0.45
            : 0.25;
      const lifecycle =
        flow.attempts.length >= 2
          ? ['SUSPECTED', 'EVIDENCE_COLLECTED', 'REPRODUCTION_ATTEMPTED', verificationStatus]
          : ['SUSPECTED', 'EVIDENCE_COLLECTED', verificationStatus];
      const sig = `${flow.name}|${flow.failedStep ?? ''}`;
      upsert({
        fingerprint: makeFingerprint(category, route, sig),
        title: `${flow.status}: ${flow.name}`,
        category,
        severity: flow.critical ? 'critical' : 'medium',
        confidence,
        verificationStatus,
        lifecycle,
        route,
        viewport: flow.viewport,
        expected: `Step "${flow.failedStep ?? flow.name}" succeeds`,
        actual: flow.error ?? flow.status,
        rootCauseEvidence,
        reproductionSteps: stepActions,
        evidenceFiles,
        ...(flow.failureTextExcerpt ? { textExcerpt: flow.failureTextExcerpt } : {}),
      });
    }

    for (const issue of flow.issues) {
      if (issue.type === 'exception') {
        upsert({
          fingerprint: makeFingerprint('runtime-exception', route, issue.detail.split('\n')[0] ?? issue.detail),
          title: `Uncaught runtime exception on ${route}`,
          category: 'runtime-exception',
          severity: 'critical',
          confidence: 0.99,
          verificationStatus: 'VERIFIED',
          lifecycle: ['SUSPECTED', 'EVIDENCE_COLLECTED', 'VERIFIED'],
          route,
          viewport: flow.viewport,
          expected: 'Zero uncaught runtime exceptions',
          actual: issue.detail,
          rootCauseEvidence: [issue.detail.slice(0, 200)],
          reproductionSteps: stepActions,
          evidenceFiles,
        });
      } else if (issue.type === 'http5xx') {
        let ep = route;
        if (issue.url) {
          try { ep = new URL(issue.url).pathname; } catch { ep = route; }
        }
        upsert({
          fingerprint: makeFingerprint('api-5xx', ep, `${issue.method ?? 'GET'} ${issue.status ?? 500}`),
          title: `Backend HTTP ${issue.status ?? 500} on ${issue.method ?? 'GET'} ${ep}`,
          category: 'api-5xx',
          severity: 'critical',
          confidence: 0.99,
          verificationStatus: 'VERIFIED',
          lifecycle: ['SUSPECTED', 'EVIDENCE_COLLECTED', 'VERIFIED'],
          route: ep,
          viewport: flow.viewport,
          expected: 'Backend responds without 5xx error',
          actual: issue.detail,
          rootCauseEvidence: [issue.detail],
          reproductionSteps: stepActions,
          evidenceFiles,
        });
      }
    }
  }

  for (const er of engineResults) {
    for (const f of er.findings) {
      if (f.severity !== 'blocking') continue;
      upsert({
        fingerprint: makeFingerprint(er.engine, er.route, `${f.rule}:${f.message}`),
        title: `[${er.engine}] ${f.rule}: ${f.message}`,
        category: er.engine,
        severity: er.engine === 'security' ? 'high' : 'medium',
        confidence: 0.92,
        verificationStatus: 'VERIFIED',
        lifecycle: ['SUSPECTED', 'EVIDENCE_COLLECTED', 'VERIFIED'],
        route: er.route,
        expected: `Engine "${er.engine}" rule "${f.rule}" passes`,
        actual: f.message,
        rootCauseEvidence: [`${er.engine}:${f.rule}`],
        reproductionSteps: [`Navigate to ${er.route}`, `Run ${er.engine} engine`],
        evidenceFiles: f.evidence ? [f.evidence] : [],
      });
    }
  }

  return [...map.values()];
}

export function defectsToCsv(defects: DefectRecord[]): string {
  const esc = (v: string) => `"${v.replaceAll('"', '""').replace(/\r?\n/g, ' ')}"`;
  const header = ['fingerprint', 'verificationStatus', 'regressionStatus', 'category', 'severity', 'confidence', 'route', 'title', 'actual', 'occurrenceCount'].join(',');
  const rows = defects.map((d) =>
    [d.fingerprint, d.verificationStatus, d.regressionStatus, d.category, d.severity, String(d.confidence), d.route, d.title, d.actual, String(d.occurrenceCount)]
      .map(esc)
      .join(','),
  );
  return [header, ...rows].join('\n') + '\n';
}
