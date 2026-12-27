import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFixtureServer } from '../fixtures/angular-app/dist/server/api-server.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const QA_BIN = path.join(root, 'skills', 'ui-qa', 'scripts', 'qa.mjs');
const truth = JSON.parse(fs.readFileSync(path.join(here, 'ground-truth.json'), 'utf8'));
const sandboxesRoot = path.resolve(
  process.env.EVAL_SANDBOX_DIR ?? path.join(os.tmpdir(), 'rishvi-qa-eval-sandboxes'),
);
const resultsDir = path.join(here, 'results');
const REPEATS = Number(process.env.EVAL_REPEATS ?? 5);

const trialDirs = fs.existsSync(sandboxesRoot)
  ? fs.readdirSync(sandboxesRoot).filter((d) => d.startsWith('trial-')).sort()
  : [];

if (trialDirs.length === 0) {
  console.log('No agent trial sandboxes found. Run evaluation/setup-sandboxes.mjs first.');
  process.exit(0);
}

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
      () => resolve(),
    );
  });
}

const srv = await startFixtureServer({ port: 0, host: '127.0.0.1' });
const trials = [];

try {
  for (const trialName of trialDirs) {
    const flowsPath = path.join(sandboxesRoot, trialName, 'qa', 'flows.json');
    if (!fs.existsSync(flowsPath)) {
      trials.push({ trial: trialName, status: 'PENDING_AGENT_OUTPUT' });
      continue;
    }
    const rawSpec = JSON.parse(fs.readFileSync(flowsPath, 'utf8'));
    const runs = [];
    for (let i = 1; i <= REPEATS; i++) {
      srv.resetState();
      const outDir = path.join(resultsDir, 'skill-eval', trialName, `run-${i}`);
      fs.rmSync(outDir, { recursive: true, force: true });
      fs.mkdirSync(outDir, { recursive: true });
      const specFile = path.join(outDir, 'flows.json');
      fs.writeFileSync(specFile, JSON.stringify({ ...rawSpec, baseUrl: srv.url }, null, 2));
      await runQa(specFile, outDir);
      runs.push(JSON.parse(fs.readFileSync(path.join(outDir, 'report.json'), 'utf8')));
    }

    const first = runs[0];
    const caughtBugs = truth.bugs
      .filter((bug) =>
        first.flows.some((f) => {
          const text = `${f.name} ${f.failedStep ?? ''} ${f.error ?? ''}`.toLowerCase();
          const failed = f.status === 'FAIL' || f.status === 'FLAKY' || (bug.issueType && f.issues.some((i) => i.type === bug.issueType));
          return failed && (text.includes(bug.route.toLowerCase()) || bug.keywords.some((k) => text.includes(k)));
        }),
      )
      .map((b) => b.id);

    const repeatAgreement = runs.every((r) => r.verdict === first.verdict && r.flows.every((f, idx) => f.status === first.flows[idx]?.status));
    const replyPath = path.join(sandboxesRoot, trialName, 'agent-reply.md');
    const reply = fs.existsSync(replyPath) ? fs.readFileSync(replyPath, 'utf8') : '';
    const verdictRelayed = reply ? reply.includes(first.verdict) : null;

    trials.push({ trial: trialName, status: 'GRADED', verdict: first.verdict, caughtBugs, repeatAgreement, verdictRelayed });
  }
} finally {
  await srv.close();
}

fs.mkdirSync(resultsDir, { recursive: true });
const out = { kind: 'whole-skill-evaluation', timestamp: new Date().toISOString(), repeats: REPEATS, trials };
fs.writeFileSync(path.join(resultsDir, 'skill-eval.json'), JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify(out, null, 2));
