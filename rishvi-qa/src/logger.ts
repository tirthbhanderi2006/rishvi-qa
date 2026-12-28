import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Redactor } from './redact.js';
import { restrictPermissions } from './session.js';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface StructuredLogEntry {
  timestamp: string;
  level: LogLevel;
  correlationId: string;
  event: string;
  data?: Record<string, unknown>;
}

export class StructuredLogger {
  readonly correlationId: string;
  private readonly entries: StructuredLogEntry[] = [];
  private readonly auditPath: string | undefined;

  constructor(options: { correlationId?: string; redactor?: Redactor; auditPath?: string } = {}) {
    this.correlationId = options.correlationId ?? crypto.randomUUID();
    this.redactor = options.redactor;
    this.auditPath = options.auditPath;
  }

  private readonly redactor: Redactor | undefined;

  log(level: LogLevel, event: string, data?: Record<string, unknown>): StructuredLogEntry {
    const safeData = data && this.redactor ? this.redactor.redactJson(data) : data;
    const entry: StructuredLogEntry = {
      timestamp: new Date().toISOString(),
      level,
      correlationId: this.correlationId,
      event: this.redactor ? this.redactor.redactText(event) : event,
      ...(safeData ? { data: safeData } : {}),
    };
    this.entries.push(entry);
    if (this.entries.length > 1000) this.entries.shift();
    return entry;
  }

  audit(event: string, data?: Record<string, unknown>): StructuredLogEntry {
    const entry = this.log('info', event, data);
    if (this.auditPath) {
      try {
        const dir = path.dirname(this.auditPath);
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
        restrictPermissions(dir, true);
        fs.appendFileSync(this.auditPath, JSON.stringify(entry) + '\n', { encoding: 'utf8', mode: 0o600 });
        restrictPermissions(this.auditPath, false);
      } catch {
        // Audit write must not crash the test runner itself
      }
    }
    return entry;
  }

  getEntries(): StructuredLogEntry[] {
    return [...this.entries];
  }
}
