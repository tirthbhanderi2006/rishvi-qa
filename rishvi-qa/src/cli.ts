import fs from 'node:fs';
import path from 'node:path';
import { runSpecializedEngines, type EngineName } from './engines.js';
import { discoverRepository } from './intelligence.js';
import { LearningStore } from './learning.js';
import { runPlatformPipeline } from './orchestrator.js';
import { buildTestPlan } from './planner.js';
import { writeReportFiles } from './report.js';
import { runSpec } from './runner.js';
import { ConfigError, loadSpecFile, parseCliArgs } from './spec.js';

const ALL_ENGINES: EngineName[] = ['a11y', 'responsive', 'performance', 'security', 'visual'];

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

function parseEngineList(raw: string | undefined): EngineName[] {
  if (!raw) return ALL_ENGINES;
  const list = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  for (const e of list) {
    if (!ALL_ENGINES.includes(e as EngineName)) {
      throw new ConfigError(`unknown engine "${e}" (supported: ${ALL_ENGINES.join(', ')})`);
    }
  }
  return list as EngineName[];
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
      const inv = discoverRepository(repo, diffRef ? { diffRef } : {});
      const learning = new LearningStore(process.cwd());
      const plan = buildTestPlan(inv, { baseUrl, learning });
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, JSON.stringify(plan.jsonSpec, null, 2) + '\n', 'utf8');
      const planMeta = outPath.replace(/\.json$/i, '.plan.json');
      fs.writeFileSync(planMeta, JSON.stringify(plan, null, 2) + '\n', 'utf8');
      process.stdout.write(`Planned ${plan.entries.length} flow(s) (${plan.traceabilityGaps.length} gap(s)) → ${outPath}\n`);
      return;
    }

    if (sub === 'engines') {
      const f = parseSubcommandFlags(argv.slice(1));
      const baseUrl = f.get('--url')?.[0];
      if (!baseUrl) throw new ConfigError('engines requires --url <baseUrl>');
      const routes = (f.get('--routes')?.[0] ?? '/').split(',').map((s) => s.trim()).filter(Boolean);
      const engines = parseEngineList(f.get('--engines')?.[0]);
      const outDir = path.resolve(f.get('--out')?.[0] ?? 'qa-report');
      const allowHosts = f.get('--allow') ?? [];
      const chromePath = f.get('--chrome')?.[0] ?? process.env.CHROME_PATH;
      const results = await runSpecializedEngines({
        baseUrl,
        routes,
        engines,
        allowHosts,
        outDir,
        approveBaselines: f.has('--approve-baselines'),
        ...(chromePath ? { chromePath } : {}),
        noSandbox: f.has('--no-sandbox') || Boolean(process.env.QA_NO_SANDBOX),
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
      const engines = f.has('--engines') ? parseEngineList(f.get('--engines')?.[0]) : [];
      const vpRaw = f.get('--viewport')?.[0] ?? 'both';
      const viewports = vpRaw === 'desktop' ? ['desktop' as const] : vpRaw === 'mobile' ? ['mobile' as const] : ['desktop' as const, 'mobile' as const];
      const retriesRaw = f.get('--retries')?.[0];
      const timeoutRaw = f.get('--timeout')?.[0];
      const settleRaw = f.get('--settle-timeout')?.[0];
      const chromePath = f.get('--chrome')?.[0] ?? process.env.CHROME_PATH;
      const uploadDir = f.get('--upload-dir')?.[0];
      const session = f.get('--session')?.[0];

      const out = await runPlatformPipeline({
        ...(baseUrl ? { baseUrl } : {}),
        ...(repoPath ? { repoPath } : {}),
        ...(diffRef ? { diffRef } : {}),
        ...(flowsPath ? { flowsPath } : {}),
        outDir,
        allowHosts: f.get('--allow') ?? [],
        ...(uploadDir ? { uploadDir: path.resolve(uploadDir) } : {}),
        ...(session ? { session } : {}),
        engines,
        approveBaselines: f.has('--approve-baselines'),
        learn: f.has('--learn'),
        viewports,
        stepTimeoutMs: timeoutRaw ? Number(timeoutRaw) : 8000,
        commandTimeoutMs: 15000,
        settleTimeoutMs: settleRaw ? Number(settleRaw) : 10000,
        retries: retriesRaw !== undefined ? Number(retriesRaw) : 1,
        ...(chromePath ? { chromePath } : {}),
        noSandbox: f.has('--no-sandbox') || Boolean(process.env.QA_NO_SANDBOX),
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

    // Default backward-compatible flow runner: node qa.mjs qa/flows.json [options]
    const opts = parseCliArgs(argv);
    const spec = loadSpecFile(opts.specPath);
    const report = await runSpec(spec, opts, { signal: controller.signal });
    const { mdPath, jsonPath } = writeReportFiles(opts.outDir, report);

    for (const f of report.flows) {
      process.stdout.write(`${f.status} ${f.viewport} ${f.name}\n`);
    }
    if (report.reason) {
      process.stderr.write(`${report.verdict}: ${report.reason}\n`);
    }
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
