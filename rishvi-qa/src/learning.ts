import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DefectRecord } from './defects.js';
import type { QaReport, Verdict } from './report.js';
import { restrictPermissions } from './session.js';

export interface FlowHistoryStats {
  runs: number;
  passes: number;
  failures: number;
  flakies: number;
  lastStatus: string;
  lastSeenAt: string;
}

export interface DefectHistoryEntry {
  fingerprint: string;
  title: string;
  route: string;
  firstSeenAt: string;
  lastSeenAt: string;
  totalOccurrences: number;
}

export interface RunHistorySnapshot {
  id: string;
  timestamp: string;
  verdict: Verdict;
  passed: number;
  failed: number;
  flaky: number;
  defectFingerprints: string[];
  flowStatuses: Record<string, string>;
}

export interface LearningAuditEntry {
  timestamp: string;
  action: 'RECORD_RUN' | 'ROLLBACK_LAST_RUN';
  runId: string;
  detail: string;
}

export interface HistoryFile {
  version: 2;
  updatedAt: string;
  checksum?: string;
  flows: Record<string, FlowHistoryStats>;
  defects: Record<string, DefectHistoryEntry>;
  runs: RunHistorySnapshot[];
  auditTrail: LearningAuditEntry[];
}

export interface RegressionDelta {
  comparedToTimestamp?: string;
  newlyFailingFlows: string[];
  newlyPassingFlows: string[];
  recurringDefects: string[];
  newDefects: string[];
  resolvedDefects: string[];
  recommendedScenarios: string[];
}

function computeChecksum(data: Omit<HistoryFile, 'checksum'>): string {
  return crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
}

export class LearningStore {
  private data: HistoryFile;
  readonly filePath: string;
  integrityValid = true;

  constructor(cwd = process.cwd(), filePath?: string) {
    this.filePath = filePath ?? path.join(cwd, '.rishvi-qa', 'history.json');
    this.data = this.load();
  }

  private empty(): HistoryFile {
    return { version: 2, updatedAt: new Date().toISOString(), flows: {}, defects: {}, runs: [], auditTrail: [] };
  }

  private load(): HistoryFile {
    if (!fs.existsSync(this.filePath)) return this.empty();
    try {
      const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8')) as Omit<Partial<HistoryFile>, 'version'> & { version?: number };
      if ((parsed.version === 1 || parsed.version === 2) && parsed.flows && parsed.defects && Array.isArray(parsed.runs)) {
        const normalized: HistoryFile = {
          version: 2,
          updatedAt: parsed.updatedAt ?? new Date().toISOString(),
          flows: parsed.flows,
          defects: parsed.defects,
          runs: parsed.runs.map((r) => ({ ...r, id: (r as RunHistorySnapshot).id ?? crypto.randomUUID() })),
          auditTrail: Array.isArray(parsed.auditTrail) ? parsed.auditTrail : [],
        };
        if (parsed.version === 2 && parsed.checksum) {
          const { checksum, ...body } = { ...normalized, checksum: parsed.checksum };
          void checksum;
          this.integrityValid = computeChecksum(body) === parsed.checksum;
        }
        return normalized;
      }
    } catch {
      this.integrityValid = false;
    }
    return this.empty();
  }

  getPreviousFingerprints(): Set<string> {
    const prev = this.data.runs[this.data.runs.length - 1];
    return new Set(prev?.defectFingerprints ?? []);
  }

  getRouteRiskBoost(routePath: string): { boost: number; reasons: string[] } {
    let boost = 0;
    const reasons: string[] = [];
    const matchingDefects = Object.values(this.data.defects).filter((d) => d.route === routePath);
    if (matchingDefects.length > 0) {
      boost += 30;
      reasons.push(`historical defect recurrence on ${routePath} (${matchingDefects.length} fingerprint(s), +30)`);
    }
    const flakyFlows = Object.entries(this.data.flows).filter(
      ([name, s]) => name.includes(routePath) && s.flakies > 0,
    );
    if (flakyFlows.length > 0) {
      boost += 15;
      reasons.push(`historical flaky behavior on ${routePath} (+15)`);
    }
    return { boost, reasons };
  }

  computeDelta(report: QaReport, defects: DefectRecord[]): RegressionDelta {
    const prev = this.data.runs[this.data.runs.length - 1];
    const recommendations: string[] = [];

    for (const [name, st] of Object.entries(this.data.flows)) {
      if (st.flakies >= 2) {
        recommendations.push(`Stabilize flaky flow "${name}" (${st.flakies}/${st.runs} flaky runs).`);
      }
    }
    for (const d of defects) {
      if (d.category === 'a11y' || d.category === 'security' || d.category === 'visual') {
        recommendations.push(`Add dedicated regression assertion for ${d.category} issue on ${d.route}: ${d.title}`);
      }
    }

    if (!prev) {
      return {
        newlyFailingFlows: [],
        newlyPassingFlows: [],
        recurringDefects: [],
        newDefects: defects.map((d) => d.fingerprint),
        resolvedDefects: [],
        recommendedScenarios: [...new Set(recommendations)].slice(0, 10),
      };
    }

    const newlyFailingFlows: string[] = [];
    const newlyPassingFlows: string[] = [];
    for (const f of report.flows) {
      const key = `${f.name}::${f.viewport}`;
      const oldStatus = prev.flowStatuses[key];
      if (!oldStatus) continue;
      if (oldStatus === 'PASS' && f.status !== 'PASS') newlyFailingFlows.push(key);
      if (oldStatus !== 'PASS' && f.status === 'PASS') newlyPassingFlows.push(key);
    }

    const prevSet = new Set(prev.defectFingerprints);
    const curSet = new Set(defects.map((d) => d.fingerprint));
    return {
      comparedToTimestamp: prev.timestamp,
      newlyFailingFlows,
      newlyPassingFlows,
      recurringDefects: [...curSet].filter((fp) => prevSet.has(fp)),
      newDefects: [...curSet].filter((fp) => !prevSet.has(fp)),
      resolvedDefects: [...prevSet].filter((fp) => !curSet.has(fp)),
      recommendedScenarios: [...new Set(recommendations)].slice(0, 10),
    };
  }

  private persist(): void {
    const { checksum: _old, ...body } = this.data;
    void _old;
    const payload: HistoryFile = { ...body, checksum: computeChecksum(body) };
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    restrictPermissions(dir, true);
    const tmp = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
    restrictPermissions(tmp, false);
    fs.renameSync(tmp, this.filePath);
    restrictPermissions(this.filePath, false);
    this.data = payload;
  }

  recordRun(report: QaReport, defects: DefectRecord[]): RunHistorySnapshot {
    const now = report.timestamp;
    const runId = crypto.randomUUID();
    const flowStatuses: Record<string, string> = {};

    for (const f of report.flows) {
      const key = `${f.name}::${f.viewport}`;
      flowStatuses[key] = f.status;
      const cur = this.data.flows[key] ?? {
        runs: 0, passes: 0, failures: 0, flakies: 0, lastStatus: f.status, lastSeenAt: now,
      };
      cur.runs += 1;
      if (f.status === 'PASS') cur.passes += 1;
      else if (f.status === 'FLAKY') cur.flakies += 1;
      else cur.failures += 1;
      cur.lastStatus = f.status;
      cur.lastSeenAt = now;
      this.data.flows[key] = cur;
    }

    for (const d of defects) {
      const existing = this.data.defects[d.fingerprint];
      if (existing) {
        existing.lastSeenAt = now;
        existing.totalOccurrences += d.occurrenceCount;
      } else {
        this.data.defects[d.fingerprint] = {
          fingerprint: d.fingerprint,
          title: d.title,
          route: d.route,
          firstSeenAt: now,
          lastSeenAt: now,
          totalOccurrences: d.occurrenceCount,
        };
      }
    }

    const snap: RunHistorySnapshot = {
      id: runId,
      timestamp: now,
      verdict: report.verdict,
      passed: report.summary.passed,
      failed: report.summary.failed,
      flaky: report.summary.flaky,
      defectFingerprints: defects.map((d) => d.fingerprint),
      flowStatuses,
    };
    this.data.runs.push(snap);
    if (this.data.runs.length > 50) this.data.runs = this.data.runs.slice(-50);
    this.data.auditTrail.push({
      timestamp: now,
      action: 'RECORD_RUN',
      runId,
      detail: `verdict=${report.verdict}, flows=${report.summary.totalRuns}, defects=${defects.length}`,
    });
    if (this.data.auditTrail.length > 100) this.data.auditTrail = this.data.auditTrail.slice(-100);
    this.data.updatedAt = now;
    this.persist();
    return snap;
  }

  /**
   * Reversible update: removes the most recently appended run snapshot with an audit entry.
   */
  rollbackLastRun(): RunHistorySnapshot | null {
    const removed = this.data.runs.pop();
    if (!removed) return null;
    this.data.auditTrail.push({
      timestamp: new Date().toISOString(),
      action: 'ROLLBACK_LAST_RUN',
      runId: removed.id,
      detail: `rolled back run from ${removed.timestamp} (${removed.verdict})`,
    });
    this.data.updatedAt = new Date().toISOString();
    this.persist();
    return removed;
  }

  getData(): HistoryFile {
    return this.data;
  }
}
