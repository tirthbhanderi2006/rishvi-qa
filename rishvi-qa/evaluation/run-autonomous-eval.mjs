import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startFixtureServer } from '../fixtures/angular-app/dist/server/api-server.mjs';
import { exploreApplication } from '../dist/src/autonomous.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const resultsDir = path.join(here, 'results');
fs.mkdirSync(resultsDir, { recursive: true });

// Known ground-truth public routes discoverable from `/` navigation (no auth, no manual flows!)
const EXPECTED_PUBLIC_ROUTES = new Set(['/', '/login', '/account', '/register', '/order', '/shipping', '/search', '/export', '/crash']);
const TRIALS = Number(process.env.AUTO_EVAL_TRIALS ?? 3);

const srv = await startFixtureServer({ port: 0, host: '127.0.0.1' });
const trialResults = [];

try {
  for (let i = 1; i <= TRIALS; i++) {
    srv.resetState();
    const outDir = path.join(resultsDir, `autonomous-trial-${i}`);
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.mkdirSync(outDir, { recursive: true });

    const t0 = Date.now();
    // ZERO manual flows supplied — pure autonomous exploration from baseUrl only!
    const kg = await exploreApplication({
      baseUrl: srv.url,
      mode: 'autonomous',
      maxDepth: 2,
      maxSteps: 20,
      timeoutMs: 45_000,
      settleTimeoutMs: 4000,
      noSandbox: Boolean(process.env.QA_NO_SANDBOX),
      outDir,
      cwd: os.tmpdir(),
    });
    const durationMs = Date.now() - t0;

    const foundSet = new Set(kg.discoveredRoutes);
    const tpRoutes = [...foundSet].filter((r) => EXPECTED_PUBLIC_ROUTES.has(r)).length;
    const precision = foundSet.size > 0 ? Number((tpRoutes / foundSet.size).toFixed(3)) : 0;
    const recall = Number((tpRoutes / EXPECTED_PUBLIC_ROUTES.size).toFixed(3));
    const blockingIssues = kg.issues.filter((iss) => iss.severity === 'blocking');
    const caughtCrash = blockingIssues.some((iss) => iss.route === '/crash' && iss.type === 'exception');

    trialResults.push({
      trial: i,
      durationMs,
      stepsExecuted: kg.stats.stepsExecuted,
      discoveredRoutes: kg.discoveredRoutes.length,
      formsDiscovered: kg.discoveredForms.length,
      workflowsDiscovered: kg.workflows.length,
      apisObserved: kg.observedApis.length,
      routePrecision: precision,
      routeRecall: recall,
      blockingIssuesFound: blockingIssues.length,
      caughtSeededCrashException: caughtCrash,
      blockedNavigations: kg.stats.blockedCount,
      skippedDestructive: kg.stats.skippedDestructiveCount,
    });
    console.log(
      `Trial ${i}/${TRIALS}: routes=${kg.discoveredRoutes.length} (P=${precision}, R=${recall}), forms=${kg.discoveredForms.length}, apis=${kg.observedApis.length}, blockingIssues=${blockingIssues.length}, caughtCrash=${caughtCrash} (${durationMs}ms)`,
    );
  }
} finally {
  await srv.close();
}

const report = {
  kind: 'autonomous-evaluation',
  timestamp: new Date().toISOString(),
  note: 'Zero manual flows supplied; autonomous runtime explorer only. Defects requiring semantic domain assertions (e.g. order math, invalid email acceptance) require guided requirements or LLM reasoning.',
  trials: trialResults,
};

const outPath = path.join(resultsDir, 'autonomous-eval.json');
fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + '\n');
console.log(`\nSaved autonomous evaluation report → ${outPath}`);
