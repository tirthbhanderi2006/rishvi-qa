import fs from 'node:fs';
import path from 'node:path';
import { exploreApplication, type OperatingMode } from './autonomous.js';
import type { BrowserEngineName } from './browser-adapters.js';
import { ALL_SPECIALIST_ENGINES, runSpecializedEngines, type EngineName } from './engines.js';
import { discoverRepository } from './intelligence.js';
import { LearningStore } from './learning.js';
import { runPlatformPipeline, type ReportFormat } from './orchestrator.js';
import { buildTestPlan } from './planner.js';
import { writeReportFiles } from './report.js';
import { runSpec } from './runner.js';
import { ConfigError, loadSpecFile, parseCliArgs } from './spec.js';

const BROWSERS = new Set<BrowserEngineName>(['chromium', 'chrome', 'brave', 'edge', 'firefox', 'safari']);
const MODES = new Set<OperatingMode>(['autonomous', 'guided', 'combined']);
const REPORT_FORMATS = new Set<ReportFormat>(['all', 'html', 'json', 'md']);

function parseSubcommandFlags(args: string[]): Map<string, string[]> {
  const flags = new Map<string, string[]>();
  for (let i = 0; i < args.length; i++) {
    const t = args[i]!;
    if (!t.startsWith('--')) continue;
    const next = args[i + 1];
    if (next === undefined || next.startsWith('--')) {
      flags.set(t, [...(flags.get(t) ?? []), 'true']);
    } else {
      flags.set(t, [...(flags.get(t) ?? []), next]);
      i++;
    }
  }
  return flags;
}

function parseIntFlag(name: string, raw: string | undefined, fallback: number, min: number): number {
  if (raw === undefined || raw === '') return fallback;
  if (!/^\d+$/.test(raw)) throw new ConfigError(`${name} requires a non-negative integer (got "${raw}")`);
  const n = Number(raw);
  if (n < min) throw new ConfigError(`${name} must be >= ${min} (got ${n})`);
  return n;
}

function parseFloatFlag(name: string, raw: string | undefined, fallback: number | undefined): number | undefined {
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) throw new ConfigError(`${name} requires a non-negative number (got "${raw}")`);
  return n;
}

function parseEngineList(raw: string | undefined): EngineName[] {
  if (!raw) return ALL_SPECIALIST_ENGINES;
  const list = raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  for (const e of list) {
    if (!ALL_SPECIALIST_ENGINES.includes(e as EngineName)) {
      throw new ConfigError(`unknown engine "${e}" (supported: ${ALL_SPECIALIST_ENGINES.join(', ')})`);
    }
  }
  return list as EngineName[];
}

function parseBrowser(raw: string | undefined): BrowserEngineName {
  const val = (raw ?? 'chromium').toLowerCase() as BrowserEngineName;
  if (!BROWSERS.has(val)) throw new ConfigError(`unknown --browser "${val}" (supported: ${[...BROWSERS].join(', ')})`);
  return val;
}

async function main(): Promise<void> {
  const controller = new AbortController();
  const onSignal = (sig: NodeJS.Signals) => {
    process.stderr.write(`BLOCKED: received ${sig}, cancelling run and cleaning up...\n`);
    controller.abort();
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);

  const argv = process.argv.slice(2);
  const sub = argv[0];

  try {
    if (sub === 'discover') {
      const f = parseSubcommandFlags(argv.slice(1));
      const repo = f.get('--repo')?.[0] ?? process.cwd();
      const diffRef = f.get('--diff')?.[0];
      const outPath = f.get('--out')?.[0];
      const inv = discoverRepository(repo, diffRef ? { diffRef } : {});
      const json = JSON.stringify(inv, null, 2) + '\n';
      if (outPath) {
        fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
        fs.writeFileSync(path.resolve(outPath), json, 'utf8');
        process.stdout.write(`Discovered ${inv.routes.length} route(s), ${inv.endpoints.length} endpoint(s) → ${outPath}\n`);
      } else {
        process.stdout.write(json);
      }
      return;
    }

    if (sub === 'plan') {
      const f = parseSubcommandFlags(argv.slice(1));
      const repo = f.get('--repo')?.[0] ?? process.cwd();
      const baseUrl = f.get('--url')?.[0];
      if (!baseUrl) throw new ConfigError('plan requires --url <baseUrl>');
      const diffRef = f.get('--diff')?.[0];
      const outPath = path.resolve(f.get('--out')?.[0] ?? 'qa/flows.json');
      const routesRaw = f.get('--routes')?.[0];
      const includeRoutes = routesRaw ? routesRaw.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
      const inv = discoverRepository(repo, diffRef ? { diffRef } : {});
      const learning = new LearningStore(process.cwd());
      const plan = buildTestPlan(inv, { baseUrl, learning, ...(includeRoutes ? { includeRoutes } : {}) });
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, JSON.stringify(plan.jsonSpec, null, 2) + '\n', 'utf8');
      fs.writeFileSync(outPath.replace(/\.json$/i, '.plan.json'), JSON.stringify(plan, null, 2) + '\n', 'utf8');
      process.stdout.write(`Planned ${plan.entries.length} flow(s) (${plan.traceabilityGaps.length} gap(s)) → ${outPath}\n`);
      return;
    }

    if (sub === 'explore') {
      const f = parseSubcommandFlags(argv.slice(1));
      const baseUrl = f.get('--url')?.[0];
      if (!baseUrl) throw new ConfigError('explore requires --url <baseUrl>');
      const outDir = path.resolve(f.get('--out')?.[0] ?? 'qa-report');
      const kg = await exploreApplication({
        baseUrl,
        mode: (f.get('--mode')?.[0] as OperatingMode) ?? 'autonomous',
        allowHosts: f.get('--allow') ?? [],
        ...(f.get('--role')?.[0] ? { role: f.get('--role')![0]! } : {}),
        ...(f.get('--session')?.[0] ? { session: f.get('--session')![0]! } : {}),
        maxDepth: parseIntFlag('--max-depth', f.get('--max-depth')?.[0], 2, 0),
        maxSteps: parseIntFlag('--max-steps', f.get('--max-steps')?.[0], 25, 1),
        settleTimeoutMs: parseIntFlag('--settle-timeout', f.get('--settle-timeout')?.[0], 5000, 100),
        chromePath: f.get('--chrome')?.[0] ?? process.env.CHROME_PATH ?? '',
        noSandbox: f.has('--no-sandbox') || Boolean(process.env.QA_NO_SANDBOX),
        headed: f.has('--headed') || Boolean(process.env.QA_HEADED),
        outDir,
        signal: controller.signal,
      });
      process.stdout.write(
        `Explored ${kg.discoveredRoutes.length} route(s), ${kg.discoveredForms.length} form(s), ${kg.observedApis.length} API(s), ${kg.issues.length} issue(s) → ${path.join(outDir, 'knowledge-graph.json')}\n`,
      );
      process.exitCode = kg.issues.some((i) => i.severity === 'blocking') ? 1 : 0;
      return;
    }

    if (sub === 'engines') {
      const f = parseSubcommandFlags(argv.slice(1));
      const baseUrl = f.get('--url')?.[0];
      if (!baseUrl) throw new ConfigError('engines requires --url <baseUrl>');
      const routes = (f.get('--routes')?.[0] ?? '/').split(',').map((s) => s.trim()).filter(Boolean);
      const engines = parseEngineList(f.get('--engines')?.[0]);
      const outDir = path.resolve(f.get('--out')?.[0] ?? 'qa-report');
      const maxLoadMs = parseFloatFlag('--max-load-ms', f.get('--max-load-ms')?.[0], undefined);
      const maxTtfbMs = parseFloatFlag('--max-ttfb-ms', f.get('--max-ttfb-ms')?.[0], undefined);
      const maxApiLatencyMs = parseFloatFlag('--max-api-latency-ms', f.get('--max-api-latency-ms')?.[0], undefined);
      const visualThreshold = parseFloatFlag('--visual-threshold', f.get('--visual-threshold')?.[0], undefined);
      const perfBudget = {
        ...(maxLoadMs !== undefined ? { maxLoadMs } : {}),
        ...(maxTtfbMs !== undefined ? { maxTtfbMs } : {}),
        ...(maxApiLatencyMs !== undefined ? { maxApiLatencyMs } : {}),
        blocking: f.has('--fail-on-perf-budget'),
      };
      const chromePath = f.get('--chrome')?.[0] ?? process.env.CHROME_PATH;
      const results = await runSpecializedEngines({
        baseUrl,
        routes,
        engines,
        allowHosts: f.get('--allow') ?? [],
        outDir,
        approveBaselines: f.has('--approve-baselines'),
        responsiveFullMatrix: f.has('--full-responsive'),
        ...(visualThreshold !== undefined ? { visualDiffThresholdPct: visualThreshold } : {}),
        perfBudget,
        ...(f.get('--locale')?.[0] ? { locale: f.get('--locale')![0]! } : {}),
        ...(f.get('--timezone')?.[0] ? { timezone: f.get('--timezone')![0]! } : {}),
        ...(chromePath ? { chromePath } : {}),
        noSandbox: f.has('--no-sandbox') || Boolean(process.env.QA_NO_SANDBOX),
        headed: f.has('--headed') || Boolean(process.env.QA_HEADED),
      });
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, 'engines.json'), JSON.stringify(results, null, 2) + '\n', 'utf8');
      for (const r of results) {
        process.stdout.write(`${r.status} ${r.engine} ${r.route} (${r.findings.length} finding(s))\n`);
      }
      process.exitCode = results.some((r) => r.status === 'FAIL' || r.status === 'ERROR') ? 1 : 0;
      return;
    }

    if (sub === 'run') {
      const f = parseSubcommandFlags(argv.slice(1));
      const baseUrl = f.get('--url')?.[0];
      const repoPath = f.get('--repo')?.[0];
      const flowsPath = f.get('--flows')?.[0];
      const diffRef = f.get('--diff')?.[0];
      const outDir = path.resolve(f.get('--out')?.[0] ?? 'qa-report');
      const modeRaw = f.get('--mode')?.[0];
      if (modeRaw && !MODES.has(modeRaw as OperatingMode)) {
        throw new ConfigError(`invalid --mode "${modeRaw}" (expected autonomous, guided, or combined)`);
      }
      const formatRaw = (f.get('--report-format')?.[0] ?? 'all') as ReportFormat;
      if (!REPORT_FORMATS.has(formatRaw)) {
        throw new ConfigError(`invalid --report-format "${formatRaw}" (expected all, html, json, or md)`);
      }
      const browserName = parseBrowser(f.get('--browser')?.[0]);
      const engines = f.has('--engines') ? parseEngineList(f.get('--engines')?.[0]) : [];
      const routesRaw = f.get('--routes')?.[0];
      const routes = routesRaw ? routesRaw.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
      const vpRaw = f.get('--viewport')?.[0] ?? 'both';
      if (!['desktop', 'mobile', 'both'].includes(vpRaw)) {
        throw new ConfigError(`invalid --viewport "${vpRaw}" (expected desktop, mobile, or both)`);
      }
      const viewports = vpRaw === 'desktop' ? ['desktop' as const] : vpRaw === 'mobile' ? ['mobile' as const] : ['desktop' as const, 'mobile' as const];
      const retries = parseIntFlag('--retries', f.get('--retries')?.[0], 1, 0);
      const stepTimeoutMs = parseIntFlag('--timeout', f.get('--timeout')?.[0], 8000, 100);
      const settleTimeoutMs = parseIntFlag('--settle-timeout', f.get('--settle-timeout')?.[0], 10000, 100);
      const maxSteps = parseIntFlag('--max-steps', f.get('--max-steps')?.[0], 20, 1);
      const maxDepth = parseIntFlag('--max-depth', f.get('--max-depth')?.[0], 2, 0);
      const slowMoMs = parseIntFlag('--slow-mo', f.get('--slow-mo')?.[0] ?? process.env.QA_SLOW_MO, 0, 0);
      const maxLoadMs = parseFloatFlag('--max-load-ms', f.get('--max-load-ms')?.[0], undefined);
      const maxTtfbMs = parseFloatFlag('--max-ttfb-ms', f.get('--max-ttfb-ms')?.[0], undefined);
      const maxApiLatencyMs = parseFloatFlag('--max-api-latency-ms', f.get('--max-api-latency-ms')?.[0], undefined);
      const visualThreshold = parseFloatFlag('--visual-threshold', f.get('--visual-threshold')?.[0], undefined);
      const headed = f.has('--headed') || Boolean(process.env.QA_HEADED);
      const verbose = f.has('--verbose') || Boolean(process.env.QA_VERBOSE) || headed;
      const chromePath = f.get('--chrome')?.[0] ?? process.env.CHROME_PATH;
      const uploadDir = f.get('--upload-dir')?.[0];
      const session = f.get('--session')?.[0];
      const role = f.get('--role')?.[0];
      const locale = f.get('--locale')?.[0];
      const timezone = f.get('--timezone')?.[0];

      const out = await runPlatformPipeline({
        ...(baseUrl ? { baseUrl } : {}),
        ...(repoPath ? { repoPath } : {}),
        ...(diffRef ? { diffRef } : {}),
        ...(flowsPath ? { flowsPath } : {}),
        ...(modeRaw ? { mode: modeRaw as OperatingMode } : {}),
        ...(routes ? { routes } : {}),
        outDir,
        allowHosts: f.get('--allow') ?? [],
        ...(uploadDir ? { uploadDir: path.resolve(uploadDir) } : {}),
        ...(session ? { session } : {}),
        ...(role ? { role } : {}),
        ...(locale ? { locale } : {}),
        ...(timezone ? { timezone } : {}),
        browserName,
        engines,
        approveBaselines: f.has('--approve-baselines'),
        responsiveFullMatrix: f.has('--full-responsive'),
        ...(visualThreshold !== undefined ? { visualDiffThresholdPct: visualThreshold } : {}),
        perfBudget: {
          ...(maxLoadMs !== undefined ? { maxLoadMs } : {}),
          ...(maxTtfbMs !== undefined ? { maxTtfbMs } : {}),
          ...(maxApiLatencyMs !== undefined ? { maxApiLatencyMs } : {}),
          blocking: f.has('--fail-on-perf-budget'),
        },
        maxSteps,
        maxDepth,
        learn: f.has('--learn'),
        reportFormat: formatRaw,
        viewports,
        stepTimeoutMs,
        commandTimeoutMs: Math.max(15000, stepTimeoutMs + 2000),
        settleTimeoutMs,
        retries,
        ...(chromePath ? { chromePath } : {}),
        noSandbox: f.has('--no-sandbox') || Boolean(process.env.QA_NO_SANDBOX),
        headed,
        slowMoMs,
        verbose,
        signal: controller.signal,
      });

      for (const fl of out.report.flows) {
        process.stdout.write(`${fl.status} ${fl.viewport} ${fl.name}\n`);
      }
      process.stdout.write(
        `Verdict: ${out.report.verdict} (${out.defects.length} defect(s), ${out.engineResults.length} engine check(s)) → ${out.paths.htmlPath}\n`,
      );
      process.exitCode = out.report.exitCode;
      return;
    }

    // Default backward-compatible flow runner
    const opts = parseCliArgs(argv);
    const spec = loadSpecFile(opts.specPath);
    const report = await runSpec(spec, opts, { signal: controller.signal });
    const { mdPath, jsonPath } = writeReportFiles(opts.outDir, report);
    for (const f of report.flows) {
      process.stdout.write(`${f.status} ${f.viewport} ${f.name}\n`);
    }
    if (report.reason) process.stderr.write(`${report.verdict}: ${report.reason}\n`);
    process.stdout.write(`Verdict: ${report.verdict} → ${mdPath} (${jsonPath})\n`);
    process.exitCode = report.exitCode;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    process.stderr.write(`ERROR: ${msg}\n`);
    process.exitCode = 3;
  } finally {
    process.removeListener('SIGINT', onSignal);
    process.removeListener('SIGTERM', onSignal);
  }
}

void main();
