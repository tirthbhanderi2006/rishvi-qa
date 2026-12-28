import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFixtureServer } from '../../fixtures/angular-app/dist/server/api-server.mjs';
import { launchBrowser } from '../../dist/src/browser.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const QA_BIN = path.join(root, 'skills', 'ui-qa', 'scripts', 'qa.mjs');
const EMAIL = process.env.QA_FIXTURE_EMAIL ?? 'qa@rishvi.test';
const PASSWORD = process.env.QA_FIXTURE_PASSWORD ?? 'demo-pass-123';

function runCli(args, { cwd, env, bin = QA_BIN, timeoutMs = 45000 } = {}) {
  return new Promise((resolve) => {
    const child = execFile(
      process.execPath,
      [bin, ...args],
      {
        cwd: cwd ?? root,
        env: { ...process.env, QA_FIXTURE_EMAIL: EMAIL, QA_FIXTURE_PASSWORD: PASSWORD, ...env },
        timeout: timeoutMs,
      },
      (err, stdout, stderr) => {
        const code = err && typeof err.code === 'number' ? err.code : 0;
        resolve({ code, stdout: String(stdout), stderr: String(stderr) });
      },
    );
    child.on('error', (e) => resolve({ code: -1, stdout: '', stderr: String(e) }));
  });
}

function writeJson(dir, name, obj) {
  const file = path.join(dir, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(obj, null, 2));
  return file;
}

function countTempProfiles() {
  return fs.readdirSync(os.tmpdir()).filter((f) => f.startsWith('rishvi-qa-')).length;
}

describe('rishvi-qa real-browser integration suite', () => {
  let srv;
  let tmp;

  before(async () => {
    srv = await startFixtureServer({ port: 0, host: '127.0.0.1' });
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rishvi-integ-'));
  });

  after(async () => {
    await srv?.close();
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('Bug #1/#2: CLI config errors exit 3 with clear message before launching Chrome', async () => {
    const bad = writeJson(tmp, 'bad-fill.json', {
      baseUrl: srv.url,
      flows: [{ name: 'Bad fill', steps: [{ goto: '/' }, { fill: ['#x', 42] }, { expectText: 'ok' }] }],
    });
    const r = await runCli([bad, '--out', path.join(tmp, 'out-bad')]);
    assert.equal(r.code, 3);
    assert.match(r.stderr, /ERROR:.*string/i);

    const missing = await runCli(['--out', path.join(tmp, 'out-miss')]);
    assert.equal(missing.code, 3);
  });

  it('Bug #3: fake Chrome exiting immediately returns ERROR and leaves no temp profile dir', async () => {
    const before = countTempProfiles();
    const fakeChrome = path.join(tmp, 'fake-chrome.sh');
    fs.writeFileSync(fakeChrome, '#!/bin/sh\necho "boom" >&2\nexit 1\n', { mode: 0o755 });
    const spec = writeJson(tmp, 'fake-spec.json', {
      baseUrl: srv.url,
      flows: [{ name: 'Home', steps: [{ goto: '/' }, { expectText: 'Rishvi' }] }],
    });
    const outDir = path.join(tmp, 'out-fake');
    const r = await runCli([spec, '--out', outDir, '--chrome', fakeChrome, '--viewport', 'desktop', '--retries', '0']);
    assert.equal(r.code, 3);
    const report = JSON.parse(fs.readFileSync(path.join(outDir, 'report.json'), 'utf8'));
    assert.equal(report.verdict, 'ERROR');
    assert.match(report.flows[0].error, /exited before DevTools port/i);
    assert.equal(countTempProfiles(), before);
  });

  it('Bug #3: SIGTERM during slow flow terminates cleanly with no leftover temp dir', async () => {
    const before = countTempProfiles();
    const spec = writeJson(tmp, 'sigterm-spec.json', {
      baseUrl: srv.url,
      flows: [{ name: 'Slow forever', steps: [{ goto: '/slow-forever' }, { expectText: 'done' }] }],
    });
    const outDir = path.join(tmp, 'out-sigterm');
    const child = spawn(process.execPath, [QA_BIN, spec, '--out', outDir, '--viewport', 'desktop', '--settle-timeout', '20000', '--retries', '0'], {
      cwd: root,
    });
    await new Promise((r) => setTimeout(r, 1500));
    child.kill('SIGTERM');
    await new Promise((r) => child.once('exit', r));
    await new Promise((r) => setTimeout(r, 400));
    assert.equal(countTempProfiles(), before);
  });

  it('Bug #5: blocks redirect and link-click to disallowed host with zero hits; allows internal redirect & SPA nav', async () => {
    let disallowedHits = 0;
    const extSrv = http.createServer((_req, res) => {
      disallowedHits++;
      res.writeHead(200);
      res.end('nope');
    });
    await new Promise((r) => extSrv.listen(0, '127.0.0.1', r));
    const extPort = extSrv.address().port;

    try {
      // Redirect to disallowed hostname (non-loopback fake host -> blocked before DNS/network hit)
      const redirectSpec = writeJson(tmp, 'redirect-block.json', {
        baseUrl: srv.url,
        flows: [{
          name: 'Blocked external redirect',
          steps: [
            { goto: `/redirect-external?to=${encodeURIComponent(`http://blocked.invalid:${extPort}/trap`)}` },
            { expectText: 'nope' },
          ],
        }],
      });
      const outRedirect = path.join(tmp, 'out-redirect');
      const r1 = await runCli([redirectSpec, '--out', outRedirect, '--viewport', 'desktop', '--retries', '0']);
      assert.equal(r1.code, 2);
      const rep1 = JSON.parse(fs.readFileSync(path.join(outRedirect, 'report.json'), 'utf8'));
      assert.equal(rep1.verdict, 'BLOCKED');
      assert.equal(rep1.flows[0].issues.some((i) => i.type === 'policy'), true);

      // Link click to disallowed URL
      const clickSpec = writeJson(tmp, 'click-block.json', {
        baseUrl: srv.url,
        flows: [{
          name: 'Blocked link click',
          steps: [
            { goto: '/' },
            { click: '#external-link' },
            { expectText: 'nope' },
          ],
        }],
      });
      const outClick = path.join(tmp, 'out-click');
      const r2 = await runCli([clickSpec, '--out', outClick, '--viewport', 'desktop', '--retries', '0']);
      assert.equal(r2.code, 2);
      assert.equal(disallowedHits, 0);

      // Allowed internal redirect + SPA nav
      const okSpec = writeJson(tmp, 'ok-redirect.json', {
        baseUrl: srv.url,
        flows: [{
          name: 'Allowed internal redirect',
          steps: [
            { goto: '/redirect-internal?to=/login' },
            { expectUrl: '/login' },
            { expectText: 'Sign in' },
          ],
        }],
      });
      const outOk = path.join(tmp, 'out-ok-redir');
      const r3 = await runCli([okSpec, '--out', outOk, '--viewport', 'desktop', '--retries', '0']);
      assert.equal(r3.code, 0);
    } finally {
      await new Promise((r) => extSrv.close(r));
    }
  });

  it('Bug #6: killing browser mid-command rejects promptly without hanging', async () => {
    const b = await launchBrowser({
      width: 1280,
      height: 720,
      commandTimeoutMs: 15000,
      noSandbox: Boolean(process.env.QA_NO_SANDBOX),
    });
    try {
      const start = Date.now();
      const pending = b.cdp.send('Page.navigate', { url: `${srv.url}/slow-forever` });
      if (b.pid) process.kill(b.pid, 'SIGKILL');
      await assert.rejects(() => pending);
      assert.ok(Date.now() - start < 5000, 'must not wait for 15s command timeout');
    } finally {
      await b.close();
    }
  });

  it('Bug #7: invalid selector fails fast with real selector error', async () => {
    const spec = writeJson(tmp, 'bad-sel.json', {
      baseUrl: srv.url,
      flows: [{
        name: 'Bad selector',
        steps: [{ goto: '/' }, { click: 'div[[[invalid' }, { expectText: 'ok' }],
      }],
    });
    const start = Date.now();
    const outDir = path.join(tmp, 'out-badsel');
    const r = await runCli([spec, '--out', outDir, '--viewport', 'desktop', '--timeout', '8000', '--retries', '0']);
    const elapsed = Date.now() - start;
    assert.equal(r.code, 1);
    assert.ok(elapsed < 6000, `expected fast failure, took ${elapsed}ms`);
    const rep = JSON.parse(fs.readFileSync(path.join(outDir, 'report.json'), 'utf8'));
    assert.match(rep.flows[0].error, /selector|SyntaxError/i);
  });

  it('Bugs #8, #9, #10: colliding names, exact expectUrl, flaky preserves attempt 1 evidence', async () => {
    srv.resetState();
    const spec = writeJson(tmp, 'names-flaky.json', {
      baseUrl: srv.url,
      flows: [
        { name: 'a b', steps: [{ goto: '/colliding' }, { expectText: 'Ready' }] },
        { name: 'a-b', steps: [{ goto: '/colliding' }, { expectText: 'Ready' }] },
        { name: 'Exact URL check', steps: [{ goto: '/login-help?next=/login' }, { expectUrl: '/login' }] },
        { name: 'Flaky widget', steps: [{ goto: '/flaky?key=it-flaky' }, { expectText: 'Recovered successfully' }] },
      ],
    });
    const outDir = path.join(tmp, 'out-nf');
    const r = await runCli([spec, '--out', outDir, '--viewport', 'desktop', '--timeout', '1500', '--retries', '1']);
    assert.equal(r.code, 1);
    const rep = JSON.parse(fs.readFileSync(path.join(outDir, 'report.json'), 'utf8'));

    const ab1 = rep.flows.find((f) => f.name === 'a b');
    const ab2 = rep.flows.find((f) => f.name === 'a-b');
    assert.equal(ab1.status, 'PASS');
    assert.equal(ab2.status, 'PASS');
    assert.notEqual(ab1.artifacts[0].file, ab2.artifacts[0].file);
    assert.ok(fs.existsSync(path.join(outDir, ab1.artifacts[0].file)));
    assert.ok(fs.existsSync(path.join(outDir, ab2.artifacts[0].file)));

    const exact = rep.flows.find((f) => f.name === 'Exact URL check');
    assert.equal(exact.status, 'FAIL');

    const flaky = rep.flows.find((f) => f.name === 'Flaky widget');
    assert.equal(flaky.status, 'FLAKY');
    assert.equal(flaky.attempts.length, 2);
    assert.equal(flaky.attempts[0].status, 'FAIL');
    assert.equal(flaky.attempts[1].status, 'PASS');
    assert.equal(flaky.artifacts.length, 2);
    assert.ok(fs.existsSync(path.join(outDir, flaky.artifacts[0].file)));
    assert.ok(fs.existsSync(path.join(outDir, flaky.artifacts[1].file)));
    assert.equal(rep.verdict, 'FAIL');
  });

  it('Native <select>: value, label, invalid option, disabled select', async () => {
    const spec = writeJson(tmp, 'select.json', {
      baseUrl: srv.url,
      flows: [
        {
          name: 'Select by label UK',
          steps: [{ goto: '/shipping' }, { select: ['#country', { label: 'United Kingdom' }] }, { expectText: '£9.00 (UK Standard)' }],
        },
        {
          name: 'Select invalid option',
          critical: false,
          steps: [{ goto: '/shipping' }, { select: ['#country', 'ZZ'] }, { expectText: 'nope' }],
        },
        {
          name: 'Select disabled element',
          critical: false,
          steps: [{ goto: '/shipping' }, { select: ['#disabled-region', 'default'] }, { expectText: 'nope' }],
        },
      ],
    });
    const outDir = path.join(tmp, 'out-select');
    const r = await runCli([spec, '--out', outDir, '--viewport', 'desktop', '--retries', '0']);
    assert.equal(r.code, 1);
    const rep = JSON.parse(fs.readFileSync(path.join(outDir, 'report.json'), 'utf8'));
    assert.equal(rep.verdict, 'PARTIAL');
    assert.equal(rep.flows[0].status, 'PASS');
    assert.match(rep.flows[1].error, /option not found/i);
    assert.match(rep.flows[2].error, /disabled/i);
  });

  it('Saved sessions across full process restart: cookie, sessionStorage, localStorage', async () => {
    srv.resetState();
    const sessWork = path.join(tmp, 'sess-work');
    fs.mkdirSync(sessWork, { recursive: true });

    for (const mode of ['cookie', 'session', 'local']) {
      const sName = `auth-${mode}`;
      const saveSpec = writeJson(sessWork, `save-${mode}.json`, {
        baseUrl: srv.url,
        flows: [{
          name: `Login ${mode}`,
          saveSession: sName,
          steps: [
            { goto: `/login?mode=${mode}` },
            { fill: ['[data-testid=email]', '$ENV:QA_FIXTURE_EMAIL'] },
            { fill: ['[data-testid=password]', '$ENV:QA_FIXTURE_PASSWORD'] },
            { click: '[data-testid=login-submit]' },
            { expectText: 'Authenticated' },
            { expectUrl: `/account?mode=${mode}` },
          ],
        }],
      });
      const rSave = await runCli([saveSpec, '--out', path.join(sessWork, `out-save-${mode}`), '--viewport', 'desktop', '--retries', '0'], { cwd: sessWork });
      assert.equal(rSave.code, 0, `save ${mode} failed: ${rSave.stdout} ${rSave.stderr}`);

      const useSpec = writeJson(sessWork, `use-${mode}.json`, {
        baseUrl: srv.url,
        session: sName,
        flows: [{
          name: `Reuse ${mode}`,
          steps: [
            { goto: `/account?mode=${mode}` },
            { expectText: `Authenticated (${mode})` },
            { expectText: EMAIL },
          ],
        }],
      });
      const rUse = await runCli([useSpec, '--out', path.join(sessWork, `out-use-${mode}`), '--viewport', 'desktop', '--retries', '0'], { cwd: sessWork });
      assert.equal(rUse.code, 0, `reuse ${mode} failed: ${rUse.stdout} ${rUse.stderr}`);
    }

    // Missing session fails expectation cleanly (redirects to /login)
    const missingSpec = writeJson(sessWork, 'missing-sess.json', {
      baseUrl: srv.url,
      session: 'does-not-exist',
      flows: [{
        name: 'No session denied',
        steps: [{ goto: '/account?mode=cookie' }, { expectText: 'Authenticated' }],
      }],
    });
    const rMiss = await runCli([missingSpec, '--out', path.join(sessWork, 'out-miss'), '--viewport', 'desktop', '--timeout', '2000', '--retries', '0'], { cwd: sessWork });
    assert.equal(rMiss.code, 1);

    // Concurrent lock contention returns BLOCKED
    const lockDir = path.join(sessWork, '.rishvi-qa', 'sessions');
    fs.mkdirSync(lockDir, { recursive: true });
    fs.writeFileSync(path.join(lockDir, 'busy.lock'), JSON.stringify({ pid: process.pid, createdAt: Date.now() }));
    const busySpec = writeJson(sessWork, 'busy.json', {
      baseUrl: srv.url,
      session: 'busy',
      flows: [{ name: 'Busy', steps: [{ goto: '/' }, { expectText: 'Rishvi' }] }],
    });
    const rBusy = await runCli([busySpec, '--out', path.join(sessWork, 'out-busy'), '--viewport', 'desktop', '--retries', '0'], { cwd: sessWork });
    assert.equal(rBusy.code, 2);
    assert.match(rBusy.stderr, /BLOCKED:.*already in use/i);
  });

  it('Angular settle waits: delayed/chained API + WS does not block; debounce works; hanging request times out', async () => {
    const okSpec = writeJson(tmp, 'delayed.json', {
      baseUrl: srv.url,
      flows: [{
        name: 'Delayed + WS + Debounce',
        steps: [
          { goto: '/delayed' },
          { expectText: 'Chained loaded (phase2)' },
          { fill: ['#debounce-input', 'alpha'] },
          { expectText: 'Filtered: alpha' },
        ],
      }],
    });
    const rOk = await runCli([okSpec, '--out', path.join(tmp, 'out-delayed'), '--viewport', 'desktop', '--settle-timeout', '5000', '--retries', '0']);
    assert.equal(rOk.code, 0, `${rOk.stdout} ${rOk.stderr}`);

    const hangSpec = writeJson(tmp, 'hang.json', {
      baseUrl: srv.url,
      flows: [{
        name: 'Hang timeout',
        steps: [{ goto: '/slow-forever' }, { expectText: 'never' }],
      }],
    });
    const outHang = path.join(tmp, 'out-hang');
    const rHang = await runCli([hangSpec, '--out', outHang, '--viewport', 'desktop', '--settle-timeout', '800', '--retries', '0']);
    assert.equal(rHang.code, 1);
    const repHang = JSON.parse(fs.readFileSync(path.join(outHang, 'report.json'), 'utf8'));
    assert.match(repHang.flows[0].error, /did not settle.*\/api\/never/i);
  });

  it('Redaction: secret never leaks into report.md, report.json, stdout, or stderr', async () => {
    const SECRET = 'UltraSecretValue_98765';
    const spec = writeJson(tmp, 'redact.json', {
      baseUrl: srv.url,
      flows: [{
        name: 'Secret echo test',
        steps: [
          { goto: '/echo?token=querytok123' },
          { fill: ['body', '$ENV:QA_LEAK_SECRET'] },
          { expectText: 'never-matches' },
        ],
      }],
    });
    // Use actual input page so fill works, then redirect into /echo with secret in URL/console
    const spec2 = writeJson(tmp, 'redact2.json', {
      baseUrl: srv.url,
      flows: [{
        name: 'Secret echo real',
        steps: [
          { goto: `/echo?msg=${encodeURIComponent(SECRET)}&token=querytok123` },
          { goto: '/login' },
          { fill: ['[data-testid=email]', '$ENV:QA_LEAK_SECRET'] },
          { expectText: 'MISSING_SENTINEL' },
        ],
      }],
    });
    const outDir = path.join(tmp, 'out-redact');
    const r = await runCli([spec2, '--out', outDir, '--viewport', 'desktop', '--timeout', '1500', '--retries', '0'], {
      env: { QA_LEAK_SECRET: SECRET },
    });
    const md = fs.readFileSync(path.join(outDir, 'report.md'), 'utf8');
    const json = fs.readFileSync(path.join(outDir, 'report.json'), 'utf8');
    for (const blob of [md, json, r.stdout, r.stderr]) {
      assert.equal(blob.includes(SECRET), false, 'secret leaked in output!');
      assert.equal(blob.includes('querytok123'), false, 'query token leaked in output!');
    }
    assert.ok(json.includes('[REDACTED]'));
    void spec;
  });

  it('Packaging: copied plugin folder runs with zero node_modules', async () => {
    const copyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rishvi-copy-'));
    try {
      fs.cpSync(path.join(root, 'plugin.json'), path.join(copyDir, 'plugin.json'));
      fs.cpSync(path.join(root, 'skills'), path.join(copyDir, 'skills'), { recursive: true });
      assert.equal(fs.existsSync(path.join(copyDir, 'node_modules')), false);

      const spec = writeJson(copyDir, 'smoke.json', {
        baseUrl: srv.url,
        flows: [{
          name: 'Copied bundle smoke',
          steps: [{ goto: '/' }, { expectText: 'Rishvi Demo Shop' }],
        }],
      });
      const r = await runCli([spec, '--out', path.join(copyDir, 'report'), '--viewport', 'desktop', '--retries', '0'], {
        cwd: copyDir,
        bin: path.join(copyDir, 'skills', 'ui-qa', 'scripts', 'qa.mjs'),
      });
      assert.equal(r.code, 0, `${r.stdout} ${r.stderr}`);
    } finally {
      fs.rmSync(copyDir, { recursive: true, force: true });
    }
  });

  it('Extended steps: check, uncheck, hover, scroll, upload (allowed + blocked), goBack, reload, expect*, assertApi, and failure capture', async () => {
    const uploadDir = path.join(tmp, 'uploads');
    fs.mkdirSync(uploadDir, { recursive: true });
    const sampleFile = path.join(uploadDir, 'receipt.txt');
    fs.writeFileSync(sampleFile, 'synthetic receipt');
    const outsideFile = path.join(tmp, 'outside.txt');
    fs.writeFileSync(outsideFile, 'should be blocked');

    const okSpec = writeJson(tmp, 'extended-ok.json', {
      baseUrl: srv.url,
      flows: [{
        name: 'Extended controls happy path',
        steps: [
          { goto: '/' },
          { goto: '/controls' },
          { expectDisabled: '#submit-controls' },
          { expectDisabled: '#locked-btn' },
          { expectHidden: '#secret-banner' },
          { expectValue: ['#prefill-input', 'REF-2026'] },
          { expectCount: ['.item-row', 3] },
          { expectNotText: 'Tooltip revealed' },
          { hover: '#hover-target' },
          { expectText: 'Tooltip revealed' },
          { check: '#agree-terms' },
          { expectText: 'Terms accepted' },
          { uncheck: '#agree-terms' },
          { expectText: 'Terms pending' },
          { check: '#agree-terms' },
          { upload: ['#doc-upload', sampleFile] },
          { expectText: 'Attached: receipt.txt' },
          { click: '#submit-controls' },
          { assertApi: { method: 'POST', url: '/api/controls/save', status: 200, bodyContains: 'REF-2026' } },
          { expectText: 'Saved REF-2026' },
          { scroll: '#bottom-marker' },
          { expectVisible: '#bottom-marker' },
          { reload: true },
          { expectText: 'Extended controls' },
          { goBack: true },
          { expectUrl: '/' },
        ],
      }],
    });
    const outOk = path.join(tmp, 'out-ext-ok');
    const rOk = await runCli([okSpec, '--out', outOk, '--upload-dir', uploadDir, '--viewport', 'desktop', '--retries', '0']);
    assert.equal(rOk.code, 0, `${rOk.stdout} ${rOk.stderr}`);

    // Upload outside allowed directory must be BLOCKED
    const blockedSpec = writeJson(tmp, 'extended-upload-block.json', {
      baseUrl: srv.url,
      flows: [{
        name: 'Upload outside allowed dir blocked',
        steps: [
          { goto: '/controls' },
          { upload: ['#doc-upload', outsideFile] },
          { expectText: 'Attached: outside.txt' },
        ],
      }],
    });
    const outBlk = path.join(tmp, 'out-ext-blk');
    const rBlk = await runCli([blockedSpec, '--out', outBlk, '--upload-dir', uploadDir, '--viewport', 'desktop', '--retries', '0']);
    assert.equal(rBlk.code, 2, `${rBlk.stdout} ${rBlk.stderr}`);

    // Failed assertApi captures failure-time screenshot and redacted text excerpt
    const failApiSpec = writeJson(tmp, 'extended-fail-api.json', {
      baseUrl: srv.url,
      flows: [{
        name: 'Fail API & failure capture',
        steps: [
          { goto: '/controls' },
          { check: '#agree-terms' },
          { click: '#submit-controls' },
          { assertApi: { method: 'POST', url: '/api/controls/save', status: 201 } },
        ],
      }],
    });
    const outFail = path.join(tmp, 'out-ext-fail');
    const rFail = await runCli([failApiSpec, '--out', outFail, '--viewport', 'desktop', '--retries', '0']);
    assert.equal(rFail.code, 1);
    const repFail = JSON.parse(fs.readFileSync(path.join(outFail, 'report.json'), 'utf8'));
    assert.match(repFail.flows[0].error, /returned HTTP 200, expected 201/);
    assert.ok(repFail.flows[0].failureTextExcerpt?.includes('Extended controls'));
    assert.equal(repFail.flows[0].artifacts.length, 1);
    assert.equal(repFail.flows[0].artifacts[0].kind, 'failure-screenshot');
    assert.ok(fs.existsSync(path.join(outFail, repFail.flows[0].artifacts[0].file)));
  });
});
