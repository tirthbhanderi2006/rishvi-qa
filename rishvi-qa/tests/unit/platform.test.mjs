import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { discoverRepository } from '../../dist/src/intelligence.js';
import { buildTestPlan } from '../../dist/src/planner.js';
import { extractAndVerifyDefects } from '../../dist/src/defects.js';
import { LearningStore } from '../../dist/src/learning.js';
import { comparePngBuffers } from '../../dist/src/engines.js';
import { renderHtmlReport } from '../../dist/src/html-report.js';
import { buildReport } from '../../dist/src/report.js';
import { validateSpec } from '../../dist/src/spec.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function makeTinyPng(r, g, b) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf) => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(2, 0);
  ihdr.writeUInt32BE(2, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const raw = Buffer.from([
    0, r, g, b, r, g, b,
    0, r, g, b, r, g, b,
  ]);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

describe('Platform intelligence, planning, defects, learning, visual diff, HTML report', () => {
  it('discovers Angular routes, forms, API calls, and Node/.NET endpoints', () => {
    const fixtureDir = path.join(root, 'fixtures', 'angular-app');
    const inv = discoverRepository(fixtureDir, {
      changedFiles: ['src/app/pages.ts'],
    });
    assert.ok(inv.routes.some((r) => r.path === '/login'), 'should discover /login');
    assert.ok(inv.routes.some((r) => r.path === '/register'), 'should discover /register');
    assert.ok(inv.routes.some((r) => r.path === '/controls'), 'should discover /controls');
    const login = inv.routes.find((r) => r.path === '/login');
    assert.equal(login.changed, true);
    assert.ok(login.fields.some((f) => f.email));
    assert.ok(login.apiCalls.some((a) => a.url === '/api/auth/login'));
    assert.ok(inv.endpoints.some((e) => e.path === '/api/health'));
  });

  it('parses .NET controller and minimal API endpoints', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dotnet-disc-'));
    try {
      fs.writeFileSync(path.join(dir, 'OrdersController.cs'), `
        [Authorize]
        [Route("api/[controller]")]
        public class OrdersController {
          [HttpGet] public void List() {}
          [HttpPost("create")] public void Create() {}
        }
      `);
      fs.writeFileSync(path.join(dir, 'Program.cs'), `app.MapGet("/api/ping", () => "ok");`);
      const inv = discoverRepository(dir);
      assert.ok(inv.endpoints.some((e) => e.method === 'GET' && e.path === '/api/orders' && e.requiresAuth));
      assert.ok(inv.endpoints.some((e) => e.method === 'POST' && e.path === '/api/orders/create'));
      assert.ok(inv.endpoints.some((e) => e.method === 'GET' && e.path === '/api/ping'));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('generates schema-valid risk-prioritized test plan with learning boost', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plan-learn-'));
    try {
      const store = new LearningStore(dir);
      const fakeReport = buildReport({
        baseUrl: 'http://127.0.0.1:4200',
        flows: [{
          id: 'f1', name: 'Smoke: /order', viewport: 'desktop', critical: true, status: 'FAIL',
          failedStep: 'expectText "80"', error: 'wrong total',
          attempts: [{ attempt: 1, status: 'FAIL', durationMs: 10, steps: [{ index: 0, action: 'goto /order', status: 'PASS', durationMs: 5 }], issues: [] }],
          issues: [], artifacts: [],
        }],
        durationMs: 10,
      });
      const defects = extractAndVerifyDefects(fakeReport.flows);
      store.recordRun(fakeReport, defects);

      const inv = discoverRepository(path.join(root, 'fixtures', 'angular-app'), { changedFiles: [] });
      const plan = buildTestPlan(inv, { baseUrl: 'http://127.0.0.1:4200', learning: store, maxFlows: 10 });
      const validated = validateSpec(plan.jsonSpec);
      assert.ok(validated.flows.length > 0);
      const orderEntry = plan.entries.find((e) => e.route === '/order');
      assert.ok(orderEntry.rationale.some((r) => r.includes('historical defect')));
      assert.ok(plan.traceabilityGaps.length > 0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('deduplicates defects by fingerprint and tracks regression delta across runs', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'defect-learn-'));
    try {
      const store = new LearningStore(dir);
      const makeFlow = (status, vp) => ({
        id: `f-${vp}`, name: 'Export CSV', viewport: vp, critical: true, status,
        failedStep: status === 'PASS' ? undefined : 'expectText "Export failed"',
        error: status === 'PASS' ? undefined : 'not found',
        attempts: [{ attempt: 1, status, durationMs: 10, steps: [{ index: 0, action: 'goto /export', status: 'PASS', durationMs: 2 }], issues: [{ type: 'http5xx', severity: 'blocking', detail: 'POST 500 http://127.0.0.1:4200/api/export', method: 'POST', url: 'http://127.0.0.1:4200/api/export', status: 500 }] }],
        issues: [{ type: 'http5xx', severity: 'blocking', detail: 'POST 500 http://127.0.0.1:4200/api/export', method: 'POST', url: 'http://127.0.0.1:4200/api/export', status: 500 }],
        artifacts: [],
      });
      const r1 = buildReport({ baseUrl: 'http://127.0.0.1:4200', flows: [makeFlow('FAIL', 'desktop'), makeFlow('FAIL', 'mobile')], durationMs: 20 });
      const d1 = extractAndVerifyDefects(r1.flows);
      const api500 = d1.find((d) => d.category === 'api-5xx');
      assert.equal(api500.verificationStatus, 'VERIFIED');
      assert.equal(api500.occurrenceCount, 2); // Deduplicated desktop + mobile!

      store.recordRun(r1, d1);
      assert.equal(fs.statSync(store.filePath).mode & 0o777, 0o600);

      const d2 = extractAndVerifyDefects(r1.flows);
      const delta = store.computeDelta(r1, d2);
      assert.equal(delta.recurringDefects.length, d1.length);
      assert.equal(delta.newDefects.length, 0);

      const html = renderHtmlReport(r1, { defects: d1, delta, engines: [], traceabilityGaps: ['Check /admin auth'] });
      assert.ok(html.includes('Rishvi AI QA Report'));
      assert.ok(html.includes(api500.fingerprint));
      assert.equal(html.includes('https://cdn'), false, 'HTML report must work offline with zero CDNs');
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('computes pure-Node PNG visual diff accurately', () => {
    const a = makeTinyPng(10, 20, 30);
    const same = makeTinyPng(10, 20, 30);
    const diff = makeTinyPng(250, 20, 30);
    assert.equal(comparePngBuffers(a, same).diffPercent, 0);
    const res = comparePngBuffers(a, diff, 10);
    assert.equal(res.supported, true);
    assert.equal(res.diffPercent, 100);
    assert.equal(comparePngBuffers(Buffer.from('not-png'), a).supported, false);
  });
});
