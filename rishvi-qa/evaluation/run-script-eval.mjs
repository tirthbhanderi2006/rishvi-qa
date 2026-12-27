import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFixtureServer } from '../fixtures/angular-app/dist/server/api-server.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const QA_BIN = path.join(root, 'skills', 'ui-qa', 'scripts', 'qa.mjs');
const REPEATS = Number(process.env.EVAL_REPEATS ?? 5);

const truth = JSON.parse(fs.readFileSync(path.join(here, 'ground-truth.json'), 'utf8'));
const baseFlows = JSON.parse(fs.readFileSync(path.join(here, 'flows.json'), 'utf8'));
const resultsDir = path.join(here, 'results');
fs.mkdirSync(resultsDir, { recursive: true });

function runQa(specFile, outDir) {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      [QA_BIN, specFile, '--out', outDir, '--viewport', 'desktop', '--timeout', '3000', '--retries', '0'],
      {
        cwd: root,
        env: {
          ...process.env,
          QA_FIXTURE_EMAIL: process.env.QA_FIXTURE_EMAIL ?? 'qa@rishvi.test',
          QA_FIXTURE_PASSWORD: process.env.QA_FIXTURE_PASSWORD ?? 'demo-pass-123',
        },
        timeout: 120000,
      },
      (_err, stdout, stderr) => resolve({ stdout: String(stdout), stderr: String(stderr) }),
    );
  });
}

function signature(flow) {
  const issueTypes = [...new Set((flow.issues ?? []).filter((i) => i.severity === 'blocking').map((i) => i.type))].sort().join(',');
  return `${flow.status}|${flow.failedStep ?? ''}|${issueTypes}`;
}

const srv = await startFixtureServer({ port: 0, host: '127.0.0.1' });
const runs = [];

try {
  for (let i = 1; i <= REPEATS; i++) {
    srv.resetState();
    const runDir = path.join(resultsDir, `script-run-${i}`);
    fs.rmSync(runDir, { recursive: true, force: true });
    fs.mkdirSync(runDir, { recursive: true });

    const spec = { ...baseFlows, baseUrl: srv.url };
    const specFile = path.join(runDir, 'flows.json');
    fs.writeFileSync(specFile, JSON.stringify(spec, null, 2));

    await runQa(specFile, runDir);
    const report = JSON.parse(fs.readFileSync(path.join(runDir, 'report.json'), 'utf8'));
    runs.push(report);
    console.log(`Run ${i}/${REPEATS}: verdict=${report.verdict} (${report.summary.passed} pass, ${report.summary.failed} fail, ${report.summary.errored} err)`);
  }
} finally {
  await srv.close();
}

// Grade against ground truth
const first = runs[0];
const bugResults = truth.bugs.map((bug) => {
  const flow = first.flows.find((f) => f.name.startsWith(bug.id));
  const caught = Boolean(
    flow &&
      ((flow.status === 'FAIL' || flow.status === 'FLAKY') ||
        (bug.issueType && flow.issues.some((i) => i.type === bug.issueType))),
  );
  const sigs = runs.map((r) => {
    const rf = r.flows.find((f) => f.name.startsWith(bug.id));
    return rf ? signature(rf) : 'MISSING';
  });
  const agreed = sigs.every((s) => s === sigs[0]);
  return { bug: bug.id, caught, agreed, signature: sigs[0] };
});

const controlResults = truth.controls.map((ctrl) => {
  const flow = first.flows.find((f) => f.name === ctrl.name);
  const falseAlarm = !flow || flow.status !== 'PASS' || flow.issues.some((i) => i.severity === 'blocking' || (i.type === 'http4xx' && i.severity !== 'expected'));
  const sigs = runs.map((r) => {
    const rf = r.flows.find((f) => f.name === ctrl.name);
    return rf ? signature(rf) : 'MISSING';
  });
  return { control: ctrl.id, name: ctrl.name, falseAlarm, agreed: sigs.every((s) => s === sigs[0]), signature: sigs[0] };
});

const caughtCount = bugResults.filter((b) => b.caught).length;
const falseAlarms = controlResults.filter((c) => c.falseAlarm).length;
const agreementRate = [...bugResults, ...controlResults].every((x) => x.agreed) ? 100 : (
  Math.round(([...bugResults, ...controlResults].filter((x) => x.agreed).length / (bugResults.length + controlResults.length)) * 100)
);

const summary = {
  kind: 'script-evaluation',
  timestamp: new Date().toISOString(),
  repeats: REPEATS,
  bugsCaught: `${caughtCount}/${truth.bugs.length}`,
  falseAlarms,
  agreementPercent: agreementRate,
  bugs: bugResults,
  controls: controlResults,
};

fs.writeFileSync(path.join(resultsDir, 'script-eval.json'), JSON.stringify(summary, null, 2) + '\n');
console.log('\n=== SCRIPT EVALUATION SUMMARY ===');
console.log(`Bugs caught: ${summary.bugsCaught}`);
console.log(`False alarms: ${summary.falseAlarms}`);
console.log(`Repeat agreement (${REPEATS} runs): ${summary.agreementPercent}%`);
for (const b of bugResults) console.log(`  ${b.bug}: caught=${b.caught} agreed=${b.agreed} [${b.signature}]`);
for (const c of controlResults) console.log(`  ${c.control}: falseAlarm=${c.falseAlarm} agreed=${c.agreed} [${c.signature}]`);

if (caughtCount !== truth.bugs.length || falseAlarms > 0 || agreementRate !== 100) {
  process.exitCode = 1;
}
