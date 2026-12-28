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
  timestamp: string;
  verdict: Verdict;
  passed: number;
  failed: number;
  flaky: number;
  defectFingerprints: string[];
  flowStatuses: Record<string, string>;
}

export interface HistoryFile {
  version: 1;
  updatedAt: string;
  flows: Record<string, FlowHistoryStats>;
  defects: Record<string, DefectHistoryEntry>;
  runs: RunHistorySnapshot[];
}

export interface RegressionDelta {
  comparedToTimestamp?: string;
  newlyFailingFlows: string[];
  newlyPassingFlows: string[];
  recurringDefects: string[];
  newDefects: string[];
  resolvedDefects: string[];
}

export class LearningStore {
  private data: HistoryFile;
  readonly filePath: string;

  constructor(cwd = process.cwd(), filePath?: string) {
    this.filePath = filePath ?? path.join(cwd, '.rishvi-qa', 'history.json');
    this.data = this.load();
  }

  private load(): HistoryFile {
    if (!fs.existsSync(this.filePath)) {
      return { version: 1, updatedAt: new Date().toISOString(), flows: {}, defects: {}, runs: [] };
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(this.filePath, 'utf8')) as Partial<HistoryFile>;
      if (parsed.version === 1 && parsed.flows && parsed.defects && Array.isArray(parsed.runs)) {
        return parsed as HistoryFile;
      }
    } catch {
      /* corrupt history resets cleanly */
    }
    return { version: 1, updatedAt: new Date().toISOString(), flows: {}, defects: {}, runs: [] };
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
    if (!prev) {
      return {
        newlyFailingFlows: [],
        newlyPassingFlows: [],
        recurringDefects: [],
        newDefects: defects.map((d) => d.fingerprint),
        resolvedDefects: [],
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
    const recurringDefects = [...curSet].filter((fp) => prevSet.has(fp));
    const newDefects = [...curSet].filter((fp) => !prevSet.has(fp));
    const resolvedDefects = [...prevSet].filter((fp) => !curSet.has(fp));

    return {
      comparedToTimestamp: prev.timestamp,
      newlyFailingFlows,
      newlyPassingFlows,
      recurringDefects,
      newDefects,
      resolvedDefects,
    };
  }

  recordRun(report: QaReport, defects: DefectRecord[]): void {
    const now = report.timestamp;
    const flowStatuses: Record<string, string> = {};

    for (const f of report.flows) {
      const key = `${f.name}::${f.viewport}`;
      flowStatuses[key] = f.status;
      const cur = this.data.flows[key] ?? {
        runs: 0,
        passes: 0,
        failures: 0,
        flakies: 0,
        lastStatus: f.status,
        lastSeenAt: now,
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

    this.data.runs.push({
      timestamp: now,
      verdict: report.verdict,
      passed: report.summary.passed,
      failed: report.summary.failed,
      flaky: report.summary.flaky,
      defectFingerprints: defects.map((d) => d.fingerprint),
      flowStatuses,
    });
    // Keep last 50 runs bounded
    if (this.data.runs.length > 50) {
      this.data.runs = this.data.runs.slice(-50);
    }
    this.data.updatedAt = now;

    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    restrictPermissions(dir, true);
    const tmp = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
    restrictPermissions(tmp, false);
    fs.renameSync(tmp, this.filePath);
    restrictPermissions(this.filePath, false);
  }

  getData(): HistoryFile {
    return this.data;
  }
}
