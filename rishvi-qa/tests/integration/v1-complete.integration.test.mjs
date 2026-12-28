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

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const QA_BIN = path.join(root, 'skills', 'ui-qa', 'scripts', 'qa.mjs');

function runCli(args, cwd) {
  return new Promise((resolve) => {
    execFile(process.execPath, [QA_BIN, ...args], { cwd, timeout: 120000 }, (err, stdout, stderr) => {
      resolve({
        code: err && typeof err.code === 'number' ? err.code : 0,
        stdout: String(stdout),
        stderr: String(stderr),
      });
    });
  });
}

describe('v1.0 complete platform verification (autonomous, 8 engines, 10-viewport responsive, CORS, CLI validation)', () => {
  let angularSrv;
  let edgeSrv;
  let edgeUrl;
  let tmp;

  before(async () => {
    angularSrv = await startFixtureServer({ port: 0, host: '127.0.0.1' });
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rishvi-v1-'));

    edgeSrv = http.createServer((req, res) => {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      if (url.pathname === '/bad-data') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><html lang="en"><head><title>Bad Data</title></head>
          <body><main><h1>Total: NaN</h1><ul><li>Dup</li><li>Dup</li></ul></main></body></html>`);
        return;
      }
      if (url.pathname === '/bad-i18n') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><html lang="ar" dir="rtl"><head><title>RTL</title></head>
          <body><main><h1>i18n.checkout.title</h1><p>{{greeting.hello}}</p></main></body></html>`);
        return;
      }
      if (url.pathname === '/cors-bad') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><html lang="en"><head><title>CORS</title></head>
          <body><main><h1>CORS</h1><script>fetch('/api/cors-bad');</script></main></body></html>`);
        return;
      }
      if (url.pathname === '/api/cors-bad') {
        res.writeHead(200, {
          'content-type': 'application/json',
          'access-control-allow-origin': '*',
          'access-control-allow-credentials': 'true',
        });
        res.end(JSON.stringify({ ok: true }));
        return;
      }
      if (url.pathname === '/resp-overlap') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><html lang="en"><head><title>Overlap</title></head>
          <body><main>
            <nav><a href="/a">A</a> <a href="/b">B</a></nav>
            <button style="position:fixed;top:10px;left:10px;width:120px;height:40px">Btn 1</button>
            <button style="position:fixed;top:15px;left:20px;width:120px;height:40px">Btn 2</button>
            <div style="width:900px;height:20px">Wide box</div>
          </main></body></html>`);
        return;
      }
      if (url.pathname === '/destructive') {
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(`<!doctype html><html lang="en"><head><title>Admin</title></head>
          <body><main><button>Delete Account</button><a href="/safe">Safe</a></main></body></html>`);
        return;
      }
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><html lang="en"><head><title>OK</title></head><body><main><h1>OK</h1></main></body></html>');
    });
    await new Promise((r) => edgeSrv.listen(0, '127.0.0.1', r));
    edgeUrl = `http://127.0.0.1:${edgeSrv.address().port}`;
  });

  after(async () => {
    edgeSrv?.closeAllConnections?.();
    await angularSrv?.close();
    if (edgeSrv) await new Promise((r) => edgeSrv.close(r));
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('autonomous explore & run --mode autonomous require zero manual flows and skip destructive actions', async () => {
    const outDir = path.join(tmp, 'auto-run');
    const r = await runCli([
      'run',
      '--mode', 'autonomous',
      '--url', angularSrv.url,
      '--max-steps', '10',
      '--max-depth', '1',
      '--engines', 'a11y,responsive,performance,security,network,data-integrity,localization',
      '--viewport', 'desktop',
      '--retries', '0',
      '--learn',
      '--out', outDir,
    ], tmp);
    // Expected exit 1 because Angular fixture has planted /crash exception!
    assert.equal(r.code, 1, `${r.stdout} ${r.stderr}`);
    for (const f of ['knowledge-graph.json', 'plan.json', 'report.json', 'report.md', 'report.html', 'defects.json', 'defects.csv', 'engines.json']) {
      assert.ok(fs.existsSync(path.join(outDir, f)), `missing ${f}`);
    }
    const kg = JSON.parse(fs.readFileSync(path.join(outDir, 'knowledge-graph.json'), 'utf8'));
    assert.ok(kg.discoveredRoutes.length >= 5);
    assert.ok(kg.observedApis.length >= 1);

    // Destructive button skipped during autonomous explore
    const destOut = path.join(tmp, 'dest-explore');
    const rDest = await runCli(['explore', '--url', `${edgeUrl}/destructive`, '--max-steps', '2', '--out', destOut], tmp);
    assert.equal(rDest.code, 0, rDest.stderr);
    const destKg = JSON.parse(fs.readFileSync(path.join(destOut, 'knowledge-graph.json'), 'utf8'));
    assert.ok(destKg.stats.skippedDestructiveCount >= 1);
  });

  it('new engines: full 10-viewport responsive + breakpoints, CORS wildcard+creds, visual never auto-approves, network, data-integrity, localization', async () => {
    const baselinesDir = path.join(tmp, 'vis-empty');
    const outDir = path.join(tmp, 'eng-out');

    // Visual without --approve-baselines must WARN (never silently approve!)
    const vis = await runSpecializedEngines({
      baseUrl: edgeUrl, routes: ['/safe'], engines: ['visual'], outDir, baselinesDir,
      approveBaselines: false, noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(vis[0].status, 'WARN');
    assert.ok(vis[0].findings.some((f) => f.rule === 'baseline-missing'));
    assert.equal(fs.existsSync(path.join(baselinesDir, 'visual-safe.png')), false);

    // Full 10-viewport responsive + overlap + breakpoint discovery
    const resp = await runSpecializedEngines({
      baseUrl: edgeUrl, routes: ['/resp-overlap'], engines: ['responsive'], outDir, baselinesDir,
      responsiveFullMatrix: true, noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(resp[0].status, 'FAIL');
    assert.equal(resp[0].coverageMatrix.length, 10);
    assert.ok(resp[0].findings.some((f) => f.rule === 'overlapping-controls'));
    assert.ok(resp[0].findings.some((f) => f.rule === 'horizontal-overflow'));
    assert.ok(resp[0].breakpoints.length >= 1, 'should detect overflow breakpoint transition');

    // CORS wildcard with credentials
    const sec = await runSpecializedEngines({
      baseUrl: edgeUrl, routes: ['/cors-bad'], engines: ['security'], outDir, baselinesDir,
      noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(sec[0].status, 'FAIL');
    assert.ok(sec[0].findings.some((f) => f.rule === 'cors-wildcard-credentials'));

    // Data integrity (NaN + duplicate rows)
    const di = await runSpecializedEngines({
      baseUrl: edgeUrl, routes: ['/bad-data'], engines: ['data-integrity'], outDir, baselinesDir,
      noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(di[0].status, 'FAIL');
    assert.ok(di[0].findings.some((f) => f.rule === 'corrupt-rendered-value'));
    assert.ok(di[0].findings.some((f) => f.rule === 'duplicate-list-items'));

    // Localization (unresolved i18n keys + RTL detection)
    const loc = await runSpecializedEngines({
      baseUrl: edgeUrl, routes: ['/bad-i18n'], engines: ['localization'], outDir, baselinesDir,
      locale: 'ar-SA', timezone: 'Asia/Riyadh', noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(loc[0].status, 'FAIL');
    assert.equal(loc[0].metrics.dir, 'rtl');
    assert.ok(loc[0].findings.some((f) => f.rule === 'missing-translation'));

    // Network resilience (offline transition)
    const net = await runSpecializedEngines({
      baseUrl: edgeUrl, routes: ['/safe'], engines: ['network'], outDir, baselinesDir,
      noSandbox: Boolean(process.env.QA_NO_SANDBOX), cwd: tmp,
    });
    assert.equal(net[0].metrics.offlineRejectedCleanly, true);
  });

  it('strictly validates all new CLI flags and rejects invalid values with exit 3', async () => {
    for (const badArgs of [
      ['run', '--url', angularSrv.url, '--mode', 'bogus'],
      ['run', '--url', angularSrv.url, '--browser', 'opera'],
      ['run', '--url', angularSrv.url, '--report-format', 'xml'],
      ['run', '--url', angularSrv.url, '--max-steps', '0'],
      ['run', '--url', angularSrv.url, '--max-load-ms', 'abc'],
      ['run', '--url', angularSrv.url, '--viewport', 'smartwatch'],
    ]) {
      const r = await runCli(badArgs, tmp);
      assert.equal(r.code, 3, `expected exit 3 for ${badArgs.join(' ')}, got ${r.code}`);
      assert.match(r.stderr, /ERROR:/);
    }
  });
});
