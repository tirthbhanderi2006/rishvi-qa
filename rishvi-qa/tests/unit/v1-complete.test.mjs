import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createBrowserAdapter, buildLoadTestPlan, GenericDeviceCloudAdapter } from '../../dist/src/browser-adapters.js';
import { TYPED_AGENT_TOOLS } from '../../dist/src/autonomous.js';
import { defectsToCsv, extractAndVerifyDefects } from '../../dist/src/defects.js';
import { LearningStore } from '../../dist/src/learning.js';
import { StructuredLogger } from '../../dist/src/logger.js';
import { Redactor } from '../../dist/src/redact.js';
import { buildReport } from '../../dist/src/report.js';

describe('v1.0 platform completion modules', () => {
  it('browser adapters expose honest capability metadata and load test plans', () => {
    const chrom = createBrowserAdapter('chromium');
    assert.equal(chrom.getCapabilities().nativeExecution, true);
    assert.equal(chrom.getCapabilities().protocol, 'cdp');

    const ff = createBrowserAdapter('firefox');
    assert.equal(ff.getCapabilities().nativeExecution, false);
    assert.equal(ff.getCapabilities().protocol, 'webdriver-bidi');

    const saf = createBrowserAdapter('safari');
    assert.equal(saf.getCapabilities().nativeExecution, false);
    assert.equal(saf.getCapabilities().protocol, 'webdriver-classic');

    const plan = buildLoadTestPlan('k6', 'https://staging.example.com', 50, 30);
    assert.equal(plan.tool, 'k6');
    assert.ok(plan.command.includes('50'));

    const cloud = new GenericDeviceCloudAdapter('BrowserStack', 'NON_EXISTENT_BS_VAR');
    assert.equal(cloud.isConfigured(), false);
  });

  it('typed agent tool registry exposes read-only bounded tools', () => {
    assert.ok(TYPED_AGENT_TOOLS.length >= 6);
    assert.ok(TYPED_AGENT_TOOLS.every((t) => t.readOnly === true));
  });

  it('structured logger correlates and redacts secrets in audit log', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'logger-test-'));
    try {
      const redactor = new Redactor();
      redactor.registerSecret('AuditSecret999');
      const auditPath = path.join(dir, 'audit.jsonl');
      const logger = new StructuredLogger({ redactor, auditPath });
      const entry = logger.audit('run.start', { note: 'val=AuditSecret999' });
      assert.ok(entry.correlationId.length > 10);
      const raw = fs.readFileSync(auditPath, 'utf8');
      assert.equal(raw.includes('AuditSecret999'), false);
      assert.ok(raw.includes('[REDACTED]'));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('defects support confidence, regressionStatus, BLOCKED state, and CSV export', () => {
    const defects = extractAndVerifyDefects(
      [
        {
          id: 'b1', name: 'Blocked nav', viewport: 'desktop', critical: true, status: 'BLOCKED',
          attempts: [{ attempt: 1, status: 'BLOCKED', durationMs: 5, steps: [{ index: 0, action: 'goto /ext', status: 'BLOCKED', durationMs: 5 }], issues: [] }],
          issues: [], artifacts: [],
        },
        {
          id: 'f1', name: 'Broken calc', viewport: 'desktop', critical: true, status: 'FAIL',
          failedStep: 'expectText "80"', error: 'got 120',
          attempts: [
            { attempt: 1, status: 'FAIL', durationMs: 5, steps: [{ index: 0, action: 'goto /order', status: 'PASS', durationMs: 2 }], issues: [] },
            { attempt: 2, status: 'FAIL', durationMs: 5, steps: [{ index: 0, action: 'goto /order', status: 'PASS', durationMs: 2 }], issues: [] },
          ],
          issues: [], artifacts: [],
        },
      ],
      [],
      new Set(),
    );
    assert.equal(defects.find((d) => d.title.includes('Blocked')).verificationStatus, 'BLOCKED');
    const calc = defects.find((d) => d.title.includes('Broken calc'));
    assert.equal(calc.verificationStatus, 'VERIFIED');
    assert.equal(calc.confidence, 0.98);
    const csv = defectsToCsv(defects);
    assert.ok(csv.startsWith('fingerprint,verificationStatus,regressionStatus'));
    assert.ok(csv.includes('VERIFIED'));
  });

  it('learning store v2 supports SHA-256 checksum, audit trail, and reversible rollback', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'learn-v2-'));
    try {
      const store = new LearningStore(dir);
      const rep = buildReport({
        baseUrl: 'http://127.0.0.1:4200',
        flows: [{
          id: 'f1', name: 'Checkout', viewport: 'desktop', critical: true, status: 'FLAKY',
          attempts: [{ attempt: 1, status: 'FAIL', durationMs: 5, steps: [], issues: [] }],
          issues: [], artifacts: [],
        }],
        durationMs: 5,
      });
      store.recordRun(rep, []);
      store.recordRun(rep, []);
      assert.equal(store.getData().version, 2);
      assert.equal(store.getData().runs.length, 2);
      assert.equal(store.getData().auditTrail.length, 2);

      // Re-open in fresh instance and verify checksum integrity
      const reloaded = new LearningStore(dir);
      assert.equal(reloaded.integrityValid, true);
      const delta = reloaded.computeDelta(rep, []);
      assert.ok(delta.recommendedScenarios.some((s) => s.includes('flaky')));

      const rolled = reloaded.rollbackLastRun();
      assert.ok(rolled);
      assert.equal(reloaded.getData().runs.length, 1);
      assert.equal(reloaded.getData().auditTrail[reloaded.getData().auditTrail.length - 1].action, 'ROLLBACK_LAST_RUN');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
