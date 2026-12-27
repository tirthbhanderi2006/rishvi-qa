import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { computeVerdict, classifyHttpIssue, buildReport, renderMarkdown, writeReportFiles } from '../../dist/src/report.js';

const flow = (overrides = {}) => ({
  id: 'f1',
  name: 'sample',
  viewport: 'desktop',
  critical: true,
  status: 'PASS',
  attempts: [{ attempt: 1, status: 'PASS', durationMs: 10, steps: [], issues: [] }],
  issues: [],
  artifacts: [],
  ...overrides,
});

describe('Verdict policy & report consistency (Bug #10)', () => {
  it('expected 401 -> PASS; same 401 on different endpoint -> PARTIAL; unexpected API 403 -> PARTIAL; static 404 -> PASS', () => {
    const baseUrl = 'http://localhost:4200';
    const expected401 = classifyHttpIssue({
      method: 'POST', url: `${baseUrl}/api/auth/login`, status: 401, resourceType: 'XHR',
      expectedResponses: [{ method: 'POST', url: '/api/auth/login', status: 401 }], baseUrl,
    });
    assert.equal(expected401.severity, 'expected');
    assert.equal(computeVerdict([flow({ issues: [expected401] })]).verdict, 'PASS');

    const other401 = classifyHttpIssue({
      method: 'POST', url: `${baseUrl}/api/other`, status: 401, resourceType: 'XHR',
      expectedResponses: [{ method: 'POST', url: '/api/auth/login', status: 401 }], baseUrl,
    });
    assert.equal(computeVerdict([flow({ issues: [other401] })]).verdict, 'PARTIAL');

    const api403 = classifyHttpIssue({
      method: 'GET', url: `${baseUrl}/api/forbidden`, status: 403, resourceType: 'Fetch',
      expectedResponses: [], baseUrl,
    });
    assert.equal(computeVerdict([flow({ issues: [api403] })]).verdict, 'PARTIAL');

    const static404 = classifyHttpIssue({
      method: 'GET', url: `${baseUrl}/favicon.ico`, status: 404, resourceType: 'Image',
      expectedResponses: [], baseUrl,
    });
    assert.equal(static404.type, 'http4xx_static');
    assert.equal(computeVerdict([flow({ issues: [static404] })]).verdict, 'PASS');
  });

  it('UI warning only -> PASS; critical FAIL/FLAKY -> FAIL; non-critical FAIL/FLAKY -> PARTIAL; exception/5xx -> FAIL', () => {
    assert.equal(computeVerdict([flow({ issues: [{ type: 'ui', severity: 'warning', detail: 'horizontal overflow' }] })]).verdict, 'PASS');
    assert.equal(computeVerdict([flow({ critical: true, status: 'FAIL' })]).verdict, 'FAIL');
    assert.equal(computeVerdict([flow({ critical: true, status: 'FLAKY' })]).verdict, 'FAIL');
    assert.equal(computeVerdict([flow({ critical: false, status: 'FAIL' })]).verdict, 'PARTIAL');
    assert.equal(computeVerdict([flow({ critical: false, status: 'FLAKY' })]).verdict, 'PARTIAL');
    assert.equal(computeVerdict([flow({ critical: false, status: 'PASS', issues: [{ type: 'exception', severity: 'blocking', detail: 'boom' }] })]).verdict, 'FAIL');
    assert.equal(computeVerdict([flow({ critical: false, status: 'PASS', issues: [{ type: 'http5xx', severity: 'blocking', detail: '500' }] })]).verdict, 'FAIL');
    assert.equal(computeVerdict([flow()], { verdict: 'BLOCKED', reason: 'host denied' }).exitCode, 2);
    assert.equal(computeVerdict([flow()], { verdict: 'ERROR', reason: 'crash' }).exitCode, 3);
  });

  it('serializes matching report.json and report.md atomically', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'report-test-'));
    try {
      const report = buildReport({
        baseUrl: 'http://localhost:4200',
        flows: [flow({ name: 'Login check', status: 'FLAKY', attempts: [
          { attempt: 1, status: 'FAIL', failedStep: 'expectText "ok"', error: 'nope', durationMs: 20, steps: [], issues: [] },
          { attempt: 2, status: 'PASS', durationMs: 15, steps: [], issues: [] },
        ] })],
        durationMs: 35,
      });
      assert.equal(report.verdict, 'FAIL');
      assert.equal(report.exitCode, 1);
      const { jsonPath, mdPath } = writeReportFiles(dir, report);
      const parsed = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
      const md = fs.readFileSync(mdPath, 'utf8');
      assert.equal(parsed.verdict, 'FAIL');
      assert.equal(parsed.schemaVersion, '1.0');
      assert.ok(md.includes('# QA report: FAIL'));
      assert.ok(md.includes('FLAKY: Login check'));
      assert.equal(renderMarkdown(parsed), md);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
