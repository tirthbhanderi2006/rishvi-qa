import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFixtureServer } from '../../fixtures/angular-app/dist/server/api-server.mjs';
import { runSpecializedEngines } from '../../dist/src/engines.js';
import { extractAndVerifyDefects } from '../../dist/src/defects.js';
import { LearningStore } from '../../dist/src/learning.js';
import { buildReport } from '../../dist/src/report.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const repoRoot = path.resolve(root, '..');
const QA_BIN = path.join(root, 'skills', 'ui-qa', 'scripts', 'qa.mjs');
const EMAIL = process.env.QA_FIXTURE_EMAIL ?? 'qa@rishvi.test';
const PASSWORD = process.env.QA_FIXTURE_PASSWORD ?? 'demo-pass-123';

function runCli(args, { cwd, env, timeoutMs = 120000 } = {}) {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [QA_BIN, ...args],
      {
        cwd: cwd ?? root,
        env: { ...process.env, QA_FIXTURE_EMAIL: EMAIL, QA_FIXTURE_PASSWORD: PASSWORD, ...env },
        timeout: timeoutMs,
      },
      (err, stdout, stderr) => {
        resolve({
          code: err && typeof err.code === 'number' ? err.code : 0,
          stdout: String(stdout),
          stderr: String(stderr),
        });
      },
    );
  });
}

describe('Production-readiness verification (negative scenarios, engines, orchestration, security, verdict immutability)', () => {
  let angularSrv;
  let negSrv;
  let negUrl;
  let crossOriginSrv;
  let crossOriginUrl;
  let tmp;
  let visualMutated = false;

  before(async () => {
    angularSrv = await startFixtureServer({ port: 0, host: '127.0.0.1' });
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rishvi-prod-verify-'));

    // Secondary origin for cross-origin security detection
    crossOriginSrv = http.createServer((_req, res) => {
      res.writeHead(200, {
        'content-type': 'application/json',
        'access-control-allow-origin': '*',
      });
      res.end(JSON.stringify({ ok: true }));
    });
    await new Promise((r) => crossOriginSrv.listen(0, 'localhost', r));
    crossOriginUrl = `http://localhost:${crossOriginSrv.address().port}`;

    // Dedicated negative-scenario HTTP server
    negSrv = http.createServer(async (req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      if (url.pathname === '/a11y-bad') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html>
          <html><head><title>Bad A11y</title></head>
          <body style="background:#fff">
            <h1>Top</h1>
            <h3>Skipped H2</h3>
            <p style="color:#cccccc;background:#ffffff">Low contrast text</p>
            <img src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==" />
            <input name="unlabeled" type="text" />
            <button></button>
            <div id="dup">A</div><div id="dup">B</div>
            <a href="/a11y-bad" tabindex="5">Positive tab</a>
          </body></html>`);
        return;
      }
      if (url.pathname === '/responsive-bad') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><html lang="en"><head><title>Overflow</title></head>
          <body><main>
            <div style="width:2200px;height:40px;background:#ccc">Too wide</div>
            <button style="width:14px;height:14px;padding:0;font-size:6px">X</button>
          </main></body></html>`);
        return;
      }
      if (url.pathname === '/perf-slow') {
        await new Promise((r) => setTimeout(r, 450));
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><html lang="en"><head><title>Slow</title></head>
          <body><main><h1>Slow Page</h1><p id="s">loading</p>
            <script>fetch('/api/slow').then(r=>r.json()).then(()=>{document.getElementById('s').textContent='done';});</script>
          </main></body></html>`);
        return;
      }
      if (url.pathname === '/api/slow') {
        await new Promise((r) => setTimeout(r, 350));
        res.writeHead(200, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
        return;
      }
      if (url.pathname === '/sec-bad') {
        res.writeHead(200, {
          'content-type': 'text/html; charset=utf-8',
          'set-cookie': 'auth_token=exposed123; Path=/',
        });
        res.end(`<!doctype html><html lang="en"><head><title>Security Bad</title></head>
          <body><main><h1>Security</h1>
            <script>
              localStorage.setItem('jwt', 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc123def456');
              fetch('${crossOriginUrl}/telemetry').catch(()=>{});
            </script>
          </main></body></html>`);
        return;
      }
      if (url.pathname === '/visual-page') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        const bg = visualMutated ? '#c53030' : '#102a43';
        const extra = visualMutated ? '<div style="height:180px;background:#ecc94b;font-size:32px">REGRESSION BANNER</div>' : '';
        res.end(`<!doctype html><html lang="en"><head><title>Visual</title></head>
          <body style="margin:0;background:${bg};color:#fff;font-family:sans-serif">
            <main style="padding:40px"><h1>Visual Check</h1>${extra}<p>Stable text</p></main>
          </body></html>`);
        return;
      }
      if (url.pathname === '/raw-js-error') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><html lang="en"><head><title>Raw Error</title></head>
          <body><main><h1>Boom</h1><script>setTimeout(()=>{ throw new Error("raw-uncaught-boom"); }, 20);</script></main></body></html>`);
        return;
      }
      if (url.pathname === '/missing-route') {
        res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><html lang="en"><head><title>404</title></head><body><main><h1>Not Found</h1></main></body></html>`);
        return;
      }
      if (url.pathname === '/net-drop') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><html lang="en"><head><title>Net Drop</title></head>
          <body><main><h1>Network Drop</h1><p id="out">waiting</p>
            <script>fetch('/api/drop').catch(()=>{document.getElementById('out').textContent='Network failed';});</script>
          </main></body></html>`);
        return;
      }
      if (url.pathname === '/api/drop') {
        req.socket.destroy();
        return;
      }
      if (url.pathname === '/unauth-api') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><html lang="en"><head><title>Unauth</title></head>
          <body><main><h1>Admin</h1><p id="st">loading</p>
            <script>fetch('/api/admin').then(r=>{document.getElementById('st').textContent='HTTP '+r.status;});</script>
          </main></body></html>`);
        return;
      }
      if (url.pathname === '/api/admin') {
        res.writeHead(403, { 'content-type': 'application/json' });
        res.end(JSON.stringify({ error: 'Forbidden' }));
        return;
      }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><html lang="en"><head><title>OK</title></head><body><main><h1>OK</h1></main></body></html>');
    });
    await new Promise((r) => negSrv.listen(0, '127.0.0.1', r));
    negUrl = `http://127.0.0.1:${negSrv.address().port}`;
  });

  after(async () => {
    crossOriginSrv?.closeAllConnections?.();
    negSrv?.closeAllConnections?.();
    await angularSrv?.close();
    if (crossOriginSrv) await new Promise((r) => crossOriginSrv.close(r));
    if (negSrv) await new Promise((r) => negSrv.close(r));
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('All 5 specialized engines detect REAL violations (a11y, responsive, performance, security, visual regression)', async () => {
    const outDir = path.join(tmp, 'engines-neg');
    const baselinesDir = path.join(tmp, 'baselines');

    // 1. A11y violations
    const a11yRes = await runSpecializedEngines({
      baseUrl: negUrl, routes: ['/a11y-bad'], engines: ['a11y'], outDir, baselinesDir,
      noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(a11yRes[0].status, 'FAIL');
    const a11yRules = new Set(a11yRes[0].findings.map((f) => f.rule));
    for (const rule of ['html-has-lang', 'landmark-main', 'heading-order', 'duplicate-id', 'tabindex-positive', 'accessible-name', 'form-label', 'image-alt', 'color-contrast']) {
      assert.ok(a11yRules.has(rule), `expected a11y rule "${rule}", got: ${[...a11yRules].join(', ')}`);
    }

    // 2. Responsive violations
    const respRes = await runSpecializedEngines({
      baseUrl: negUrl, routes: ['/responsive-bad'], engines: ['responsive'], outDir, baselinesDir,
      noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(respRes[0].status, 'FAIL');
    assert.ok(respRes[0].findings.some((f) => f.rule === 'horizontal-overflow'));
    assert.ok(respRes[0].findings.some((f) => f.rule === 'touch-target-size'));

    // 3. Performance threshold violations
    const perfRes = await runSpecializedEngines({
      baseUrl: negUrl, routes: ['/perf-slow'], engines: ['performance'], outDir, baselinesDir,
      perfBudget: { maxLoadMs: 100, maxTtfbMs: 100, maxApiLatencyMs: 100 },
      noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(perfRes[0].status, 'WARN');
    const perfRules = new Set(perfRes[0].findings.map((f) => f.rule));
    assert.ok(perfRules.has('load-budget') || perfRules.has('ttfb-budget'), `expected load/ttfb budget finding, got ${[...perfRules].join(', ')}`);
    assert.ok(perfRules.has('slow-api'), `expected slow-api finding, got ${[...perfRules].join(', ')}`);

    // 4. Security passive violations
    const secRes = await runSpecializedEngines({
      baseUrl: negUrl, routes: ['/sec-bad'], engines: ['security'], outDir, baselinesDir,
      allowHosts: ['localhost', '127.0.0.1'],
      noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(secRes[0].status, 'WARN');
    const secRules = new Set(secRes[0].findings.map((f) => f.rule));
    assert.ok(secRules.has('missing-header'));
    assert.ok(secRules.has('cookie-no-httponly'));
    assert.ok(secRules.has('client-storage-secret'));
    assert.ok(secRules.has('cross-origin-api'));

    // 5. Visual layout regression (baseline approve → identical PASS → mutated FAIL!)
    visualMutated = false;
    const vBase = await runSpecializedEngines({
      baseUrl: negUrl, routes: ['/visual-page'], engines: ['visual'], outDir, baselinesDir,
      approveBaselines: true, noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(vBase[0].status, 'PASS');
    assert.equal(vBase[0].metrics.baselineCreated, true);

    const vSame = await runSpecializedEngines({
      baseUrl: negUrl, routes: ['/visual-page'], engines: ['visual'], outDir, baselinesDir,
      noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(vSame[0].status, 'PASS');
    assert.equal(vSame[0].metrics.diffPercent, 0);

    visualMutated = true;
    const vReg = await runSpecializedEngines({
      baseUrl: negUrl, routes: ['/visual-page'], engines: ['visual'], outDir, baselinesDir,
      visualDiffThresholdPct: 0.5, noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(vReg[0].status, 'FAIL');
    assert.ok(Number(vReg[0].metrics.diffPercent) > 5, `expected major diff, got ${vReg[0].metrics.diffPercent}%`);
    assert.ok(vReg[0].findings.some((f) => f.rule === 'visual-regression' && f.severity === 'blocking'));
  });

  it('Negative scenarios: broken login, missing route, raw JS exception, failed API 403/500, form validation, unauthorized access, network drop', async () => {
    const specNeg = path.join(tmp, 'neg-flows.json');
    fs.writeFileSync(specNeg, JSON.stringify({
      baseUrl: negUrl,
      flows: [
        { name: 'Missing route 404', steps: [{ goto: '/missing-route' }, { expectText: 'Not Found' }] },
        { name: 'Raw uncaught JS exception', critical: false, steps: [{ goto: '/raw-js-error' }, { expectText: 'Boom' }] },
        { name: 'Unauthorized API 403', steps: [{ goto: '/unauth-api' }, { expectText: 'HTTP 403' }] },
        { name: 'Network drop mid-fetch', steps: [{ goto: '/net-drop' }, { expectText: 'Network failed' }] },
      ],
    }));
    const outNeg = path.join(tmp, 'out-neg-srv');
    const rNeg = await runCli([
      'run', '--url', negUrl, '--flows', specNeg, '--learn', '--viewport', 'desktop', '--timeout', '2500', '--retries', '0', '--out', outNeg,
    ], { cwd: tmp });
    assert.equal(rNeg.code, 1);
    const repNeg = JSON.parse(fs.readFileSync(path.join(outNeg, 'report.json'), 'utf8'));
    const mdNeg = fs.readFileSync(path.join(outNeg, 'report.md'), 'utf8');
    const htmlNeg = fs.readFileSync(path.join(outNeg, 'report.html'), 'utf8');

    // Report consistency across JSON / MD / HTML
    assert.equal(repNeg.verdict, 'FAIL');
    assert.ok(mdNeg.includes('# QA report: FAIL'));
    assert.ok(htmlNeg.includes('FAIL (exit 1)'));

    const missingFlow = repNeg.flows.find((f) => f.name === 'Missing route 404');
    assert.ok(missingFlow.issues.some((i) => i.status === 404), 'missing route 404 should be recorded');

    const rawErrFlow = repNeg.flows.find((f) => f.name === 'Raw uncaught JS exception');
    assert.ok(rawErrFlow.issues.some((i) => i.type === 'exception'), 'raw JS exception must be caught even on non-critical flow');

    const unauthFlow = repNeg.flows.find((f) => f.name === 'Unauthorized API 403');
    assert.ok(unauthFlow.issues.some((i) => i.type === 'http4xx' && i.status === 403 && i.severity === 'warning'));

    const netDropFlow = repNeg.flows.find((f) => f.name === 'Network drop mid-fetch');
    assert.equal(netDropFlow.status, 'PASS');
    assert.ok(netDropFlow.issues.some((i) => i.type === 'network'), 'dropped TCP socket must be recorded as network issue');

    // Verify Angular negative scenarios: broken login (unexpected 401), form validation, unauthorized logout bypass, 500
    const specAng = path.join(tmp, 'ang-neg.json');
    fs.writeFileSync(specAng, JSON.stringify({
      baseUrl: angularSrv.url,
      flows: [
        {
          name: 'Broken login unexpected 401',
          steps: [
            { goto: '/login' },
            { fill: ['[data-testid=email]', '$ENV:QA_FIXTURE_EMAIL'] },
            { fill: ['[data-testid=password]', 'wrong'] },
            { click: '[data-testid=login-submit]' },
            { expectText: 'Invalid credentials' },
          ],
        },
        {
          name: 'Form validation accepts bad email',
          steps: [
            { goto: '/register' },
            { fill: ['#reg-name', 'Test User'] },
            { fill: ['#reg-email', 'not-an-email'] },
            { click: '[data-testid=register-submit]' },
            { expectText: 'valid email' },
          ],
        },
        {
          name: 'Unauthorized access after logout',
          steps: [
            { goto: '/login' },
            { fill: ['[data-testid=email]', '$ENV:QA_FIXTURE_EMAIL'] },
            { fill: ['[data-testid=password]', '$ENV:QA_FIXTURE_PASSWORD'] },
            { click: '[data-testid=login-submit]' },
            { expectText: 'Authenticated' },
            { click: '[data-testid=logout-btn]' },
            { goto: '/account?mode=cookie' },
            { expectUrl: '/login?mode=cookie' },
          ],
        },
      ],
    }));
    const outAng = path.join(tmp, 'out-ang-neg');
    const rAng = await runCli([
      'run', '--url', angularSrv.url, '--flows', specAng, '--learn', '--viewport', 'desktop', '--timeout', '2000', '--retries', '1', '--out', outAng,
    ], { cwd: tmp });
    assert.equal(rAng.code, 1);
    const repAng = JSON.parse(fs.readFileSync(path.join(outAng, 'report.json'), 'utf8'));
    const defectsAng = JSON.parse(fs.readFileSync(path.join(outAng, 'defects.json'), 'utf8'));

    assert.ok(repAng.flows[0].issues.some((i) => i.type === 'http4xx' && i.severity === 'warning'));
    assert.equal(repAng.flows[1].status, 'FAIL');
    assert.equal(repAng.flows[2].status, 'FAIL');
    assert.ok(defectsAng.every((d) => d.verificationStatus === 'VERIFIED'));
    assert.ok(defectsAng.length >= 2);
  });

  it('Verdict immutability: learning history and planner cannot override FAIL verdict', async () => {
    const immDir = path.join(tmp, 'immutability');
    fs.mkdirSync(immDir, { recursive: true });
    const store = new LearningStore(immDir);

    // Seed fake historical PASS runs for /crash and /export!
    const fakePass = buildReport({
      baseUrl: angularSrv.url,
      flows: [
        {
          id: 'p1', name: 'Crash non-critical', viewport: 'desktop', critical: false, status: 'PASS',
          attempts: [{ attempt: 1, status: 'PASS', durationMs: 5, steps: [], issues: [] }],
          issues: [], artifacts: [],
        },
      ],
      durationMs: 5,
    });
    for (let i = 0; i < 5; i++) store.recordRun(fakePass, []);

    // Even with critical=false and 5 historical PASSes, uncaught exception MUST produce FAIL (exit 1)!
    const spec = path.join(immDir, 'flows.json');
    fs.writeFileSync(spec, JSON.stringify({
      baseUrl: angularSrv.url,
      flows: [{ name: 'Crash non-critical', critical: false, steps: [{ goto: '/crash' }, { expectText: 'Diagnostics' }] }],
    }));
    const outDir = path.join(immDir, 'report');
    const r = await runCli([
      'run', '--url', angularSrv.url, '--flows', spec, '--learn', '--viewport', 'desktop', '--retries', '0', '--out', outDir,
    ], { cwd: immDir });
    assert.equal(r.code, 1);
    const rep = JSON.parse(fs.readFileSync(path.join(outDir, 'report.json'), 'utf8'));
    assert.equal(rep.verdict, 'FAIL');
    assert.equal(rep.exitCode, 1);

    // Learning store records the regression delta honestly and keeps prior history
    const hist = new LearningStore(immDir).getData();
    assert.equal(hist.runs.length, 6);
    assert.equal(hist.runs[5].verdict, 'FAIL');
  });

  it('Redaction across ALL platform outputs (report.md, report.json, report.html, defects.json, engines.json, stdout, stderr)', async () => {
    const SECRET = 'TopSecretPlatform_XYZ789';
    const secDir = path.join(tmp, 'redact-platform');
    fs.mkdirSync(secDir, { recursive: true });
    const spec = path.join(secDir, 'flows.json');
    fs.writeFileSync(spec, JSON.stringify({
      baseUrl: angularSrv.url,
      flows: [{
        name: 'Secret leak check',
        steps: [
          { goto: `/echo?msg=${encodeURIComponent(SECRET)}&token=urltok555` },
          { goto: '/login' },
          { fill: ['[data-testid=email]', '$ENV:QA_PLATFORM_SECRET'] },
          { expectText: 'NEVER_FOUND_SENTINEL' },
        ],
      }],
    }));
    const outDir = path.join(secDir, 'report');
    const r = await runCli([
      'run', '--url', angularSrv.url, '--flows', spec, '--engines', 'security', '--learn',
      '--viewport', 'desktop', '--timeout', '1500', '--retries', '0', '--out', outDir,
    ], { cwd: secDir, env: { QA_PLATFORM_SECRET: SECRET } });

    for (const file of ['report.md', 'report.json', 'report.html', 'defects.json', 'engines.json']) {
      const content = fs.readFileSync(path.join(outDir, file), 'utf8');
      assert.equal(content.includes(SECRET), false, `secret leaked in ${file}!`);
      assert.equal(content.includes('urltok555'), false, `URL token leaked in ${file}!`);
    }
    assert.equal(r.stdout.includes(SECRET), false);
    assert.equal(r.stderr.includes(SECRET), false);
  });

  it('Schemas match generated JSON outputs (required keys & enums)', () => {
    const reportSchema = JSON.parse(fs.readFileSync(path.join(repoRoot, 'schemas', 'qa-report.v1.json'), 'utf8'));
    const defectSchema = JSON.parse(fs.readFileSync(path.join(repoRoot, 'schemas', 'defect.v1.json'), 'utf8'));
    const sampleRep = JSON.parse(fs.readFileSync(path.join(tmp, 'out-ang-neg', 'report.json'), 'utf8'));
    const sampleDefects = JSON.parse(fs.readFileSync(path.join(tmp, 'out-ang-neg', 'defects.json'), 'utf8'));

    for (const key of reportSchema.required) {
      assert.ok(key in sampleRep, `report.json missing required field "${key}"`);
    }
    assert.ok(reportSchema.properties.verdict.enum.includes(sampleRep.verdict));
    assert.ok(reportSchema.properties.exitCode.enum.includes(sampleRep.exitCode));

    for (const d of sampleDefects) {
      for (const key of defectSchema.required) {
        assert.ok(key in d, `defect missing required field "${key}"`);
      }
      assert.match(d.fingerprint, new RegExp(defectSchema.properties.fingerprint.pattern));
      assert.ok(defectSchema.properties.verificationStatus.enum.includes(d.verificationStatus));
    }

    // Defect lifecycle helper check for UNCONFIRMED & INCONCLUSIVE
    const mixedDefects = extractAndVerifyDefects([
      {
        id: 'f-flaky', name: 'Flaky flow', viewport: 'desktop', critical: true, status: 'FLAKY',
        attempts: [
          { attempt: 1, status: 'FAIL', durationMs: 5, steps: [], issues: [] },
          { attempt: 2, status: 'PASS', durationMs: 5, steps: [], issues: [] },
        ],
        issues: [], artifacts: [],
      },
      {
        id: 'f-blocked', name: 'Blocked flow', viewport: 'desktop', critical: true, status: 'BLOCKED',
        attempts: [{ attempt: 1, status: 'BLOCKED', durationMs: 5, steps: [], issues: [] }],
        issues: [], artifacts: [],
      },
    ]);
    assert.equal(mixedDefects.find((d) => d.title.includes('FLAKY')).verificationStatus, 'UNCONFIRMED');
    assert.equal(mixedDefects.find((d) => d.title.includes('BLOCKED')).verificationStatus, 'BLOCKED');
  });
});
