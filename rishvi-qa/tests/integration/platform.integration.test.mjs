import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFixtureServer } from '../../fixtures/angular-app/dist/server/api-server.mjs';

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

describe('Orchestrated platform pipeline (discover → plan → execute → engines → defects → learn → HTML)', () => {
  let srv;
  let tmp;

  before(async () => {
    srv = await startFixtureServer({ port: 0, host: '127.0.0.1' });
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rishvi-platform-'));
  });

  after(async () => {
    await srv?.close();
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('runs discover, plan, and full orchestrated run with all 5 specialist engines', async () => {
    const invPath = path.join(tmp, 'inventory.json');
    const rDisc = await runCli(['discover', '--repo', path.join(root, 'fixtures', 'angular-app'), '--out', invPath], tmp);
    assert.equal(rDisc.code, 0, rDisc.stderr);
    const inv = JSON.parse(fs.readFileSync(invPath, 'utf8'));
    assert.ok(inv.routes.length >= 10);

    const planFlows = path.join(tmp, 'planned-flows.json');
    const rPlan = await runCli(['plan', '--repo', path.join(root, 'fixtures', 'angular-app'), '--url', srv.url, '--out', planFlows], tmp);
    assert.equal(rPlan.code, 0, rPlan.stderr);
    assert.ok(fs.existsSync(planFlows));

    // Write a crisp 2-flow spec and run full orchestrated pipeline with ALL 5 specialist engines + learning!
    const specPath = path.join(tmp, 'flows.json');
    fs.writeFileSync(specPath, JSON.stringify({
      baseUrl: srv.url,
      flows: [
        { name: 'Home smoke', steps: [{ goto: '/' }, { expectText: 'Rishvi Demo Shop' }] },
        { name: 'Export 500 check', steps: [{ goto: '/export' }, { click: '[data-testid=export-btn]' }, { expectText: 'Export failed' }] },
      ],
    }));

    const outDir = path.join(tmp, 'report-run1');
    const rRun1 = await runCli([
      'run',
      '--url', srv.url,
      '--flows', specPath,
      '--engines', 'a11y,responsive,performance,security,visual',
      '--approve-baselines',
      '--learn',
      '--viewport', 'desktop',
      '--timeout', '2000',
      '--retries', '0',
      '--out', outDir,
    ], tmp);
    assert.equal(rRun1.code, 1, `${rRun1.stdout} ${rRun1.stderr}`);
    for (const file of ['report.json', 'report.md', 'report.html', 'engines.json', 'defects.json']) {
      assert.ok(fs.existsSync(path.join(outDir, file)), `missing ${file}`);
    }
    const engines = JSON.parse(fs.readFileSync(path.join(outDir, 'engines.json'), 'utf8'));
    assert.equal(engines.length, 5);
    assert.ok(engines.some((e) => e.engine === 'a11y'));
    assert.ok(engines.some((e) => e.engine === 'responsive'));
    assert.ok(engines.some((e) => e.engine === 'performance' && typeof e.metrics.loadMs === 'number'));
    assert.ok(engines.some((e) => e.engine === 'security'));
    assert.ok(engines.some((e) => e.engine === 'visual' && e.status === 'PASS'));

    const defects = JSON.parse(fs.readFileSync(path.join(outDir, 'defects.json'), 'utf8'));
    assert.ok(defects.some((d) => d.category === 'api-5xx' && d.verificationStatus === 'VERIFIED'));
    assert.ok(fs.existsSync(path.join(tmp, '.rishvi-qa', 'history.json')));

    const html = fs.readFileSync(path.join(outDir, 'report.html'), 'utf8');
    assert.ok(html.includes('Specialized QA Engines'));
    assert.ok(html.includes('Verified &amp; Deduplicated Defects'));

    // Second visual run (without --approve-baselines) compares cleanly against saved baseline!
    const outVis = path.join(tmp, 'report-vis2');
    const rVis = await runCli([
      'engines',
      '--url', srv.url,
      '--routes', '/',
      '--engines', 'visual',
      '--out', outVis,
    ], tmp);
    assert.equal(rVis.code, 0, `${rVis.stdout} ${rVis.stderr}`);
    const visRes = JSON.parse(fs.readFileSync(path.join(outVis, 'engines.json'), 'utf8'));
    assert.equal(visRes[0].status, 'PASS');
    assert.ok(Number(visRes[0].metrics.diffPercent) < 0.5, `expected visual diff < 0.5%, got ${visRes[0].metrics.diffPercent}%`);
  });
});
