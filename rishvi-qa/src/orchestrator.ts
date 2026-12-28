import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { exploreApplication, type ApplicationKnowledgeGraph, type OperatingMode } from './autonomous.js';
import { createBrowserAdapter, type BrowserEngineName } from './browser-adapters.js';
import { defectsToCsv, extractAndVerifyDefects, type DefectRecord } from './defects.js';
import { runSpecializedEngines, type EngineName, type EngineResult } from './engines.js';
import { renderHtmlReport } from './html-report.js';
import { discoverRepository, type AppInventory } from './intelligence.js';
import { LearningStore, type RegressionDelta } from './learning.js';
import { StructuredLogger } from './logger.js';
import { buildTestPlan, type TestPlan } from './planner.js';
import { Redactor } from './redact.js';
import { writeReportFiles, type QaReport } from './report.js';
import { runSpec } from './runner.js';
import { loadSpecFile, type CliOptions, type QaSpec } from './spec.js';

export type ReportFormat = 'all' | 'html' | 'json' | 'md';

export interface OrchestratorInput {
  baseUrl?: string;
  repoPath?: string;
  diffRef?: string;
  flowsPath?: string;
  mode?: OperatingMode;
  routes?: string[];
  outDir: string;
  allowHosts: string[];
  uploadDir?: string;
  session?: string;
  role?: string;
  locale?: string;
  timezone?: string;
  browserName?: BrowserEngineName;
  engines: EngineName[];
  approveBaselines?: boolean;
  responsiveFullMatrix?: boolean;
  visualDiffThresholdPct?: number;
  perfBudget?: { maxLoadMs?: number; maxTtfbMs?: number; maxApiLatencyMs?: number; blocking?: boolean };
  maxSteps?: number;
  maxDepth?: number;
  learn: boolean;
  reportFormat?: ReportFormat;
  viewports: CliOptions['viewports'];
  stepTimeoutMs: number;
  commandTimeoutMs: number;
  settleTimeoutMs: number;
  retries: number;
  chromePath?: string;
  noSandbox: boolean;
  headed?: boolean;
  slowMoMs?: number;
  verbose?: boolean;
  signal?: AbortSignal;
  cwd?: string;
}

export interface OrchestratorOutput {
  inventory?: AppInventory;
  knowledgeGraph?: ApplicationKnowledgeGraph;
  plan?: TestPlan;
  report: QaReport;
  engineResults: EngineResult[];
  defects: DefectRecord[];
  delta: RegressionDelta;
  paths: { jsonPath: string; mdPath: string; htmlPath: string; defectsPath: string };
}

function writeAtomic(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, content, 'utf8');
  fs.renameSync(tmp, filePath);
}

function readGitMeta(dir: string): { commit?: string; branch?: string } {
  try {
    const commit = execFileSync('git', ['-C', dir, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const branch = execFileSync('git', ['-C', dir, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return { commit, branch };
  } catch {
    return {};
  }
}

export async function runPlatformPipeline(input: OrchestratorInput): Promise<OrchestratorOutput> {
  const cwd = input.cwd ?? process.cwd();
  const mode: OperatingMode = input.mode ?? (input.flowsPath ? 'guided' : 'autonomous');
  const learning = new LearningStore(cwd);
  const redactor = new Redactor();
  const logger = new StructuredLogger({ redactor, auditPath: path.join(cwd, '.rishvi-qa', 'audit.jsonl') });
  const browserName = input.browserName ?? 'chromium';
  const adapter = createBrowserAdapter(browserName);
  const format: ReportFormat = input.reportFormat ?? 'all';
  const gitMeta = readGitMeta(input.repoPath ?? cwd);

  logger.audit('pipeline.start', { mode, browser: browserName, baseUrl: input.baseUrl ?? 'from-flows', role: input.role ?? 'anonymous' });

  // 1. Static Intelligence (when repoPath provided)
  let inventory: AppInventory | undefined;
  if (input.repoPath) {
    inventory = discoverRepository(input.repoPath, { ...(input.diffRef ? { diffRef: input.diffRef } : {}) });
    writeAtomic(path.join(input.outDir, 'inventory.json'), JSON.stringify(inventory, null, 2) + '\n');
  }

  // 2. Autonomous Runtime Discovery & Knowledge Graph (autonomous or combined mode)
  let knowledgeGraph: ApplicationKnowledgeGraph | undefined;
  if ((mode === 'autonomous' || mode === 'combined') && input.baseUrl && adapter.getCapabilities().nativeExecution) {
    knowledgeGraph = await exploreApplication({
      baseUrl: input.baseUrl,
      mode,
      ...(inventory ? { inventory } : {}),
      allowHosts: input.allowHosts,
      ...(input.role ? { role: input.role } : {}),
      ...(input.session ? { session: input.session } : {}),
      maxDepth: input.maxDepth ?? 2,
      maxSteps: input.maxSteps ?? 20,
      timeoutMs: Math.max(20000, input.settleTimeoutMs * 4),
      settleTimeoutMs: input.settleTimeoutMs,
      ...(input.chromePath ? { chromePath: input.chromePath } : {}),
      noSandbox: input.noSandbox,
      ...(input.headed ? { headed: true } : {}),
      redactor,
      outDir: input.outDir,
      cwd,
      ...(input.signal ? { signal: input.signal } : {}),
    });
  }

  // 3. Planning / Flow loading
  let spec: QaSpec;
  let plan: TestPlan | undefined;
  if (input.flowsPath) {
    spec = loadSpecFile(path.resolve(input.flowsPath));
  } else if (input.baseUrl) {
    const mergedInv: AppInventory = inventory ?? {
      schemaVersion: '1.0',
      generatedAt: new Date().toISOString(),
      repoPath: cwd,
      changedFiles: [],
      routes: (knowledgeGraph?.discoveredRoutes ?? ['/']).map((p) => ({
        path: p, sourceFile: 'runtime-discovery', hasAuthGuard: /account|admin|auth/i.test(p),
        apiCalls: [], fields: [], testIds: [], changed: false, changedFiles: [],
      })),
      endpoints: [],
      limitations: [],
    };
    plan = buildTestPlan(mergedInv, { baseUrl: input.baseUrl, learning, ...(input.routes ? { includeRoutes: input.routes } : {}) });
    spec = plan.spec;
    writeAtomic(path.join(input.outDir, 'plan.json'), JSON.stringify(plan, null, 2) + '\n');
  } else {
    throw new Error('provide either --flows <flows.json> or --url <baseUrl>');
  }

  for (const flow of spec.flows) {
    for (const step of flow.steps) {
      if ((step.kind === 'fill' || step.kind === 'expectValue') && step.envName) {
        redactor.registerSecret(process.env[step.envName]);
      }
    }
  }

  // 4. Functional raw-CDP execution
  const cliOpts: CliOptions = {
    specPath: input.flowsPath ? path.resolve(input.flowsPath) : path.join(input.outDir, 'plan.json'),
    outDir: input.outDir,
    allowHosts: input.allowHosts,
    viewports: input.viewports,
    stepTimeoutMs: input.stepTimeoutMs,
    commandTimeoutMs: input.commandTimeoutMs,
    settleTimeoutMs: input.settleTimeoutMs,
    retries: input.retries,
    noSandbox: input.noSandbox,
  };
  if (input.uploadDir) cliOpts.uploadDir = input.uploadDir;
  if (input.session) cliOpts.session = input.session;
  if (input.chromePath) cliOpts.chromePath = input.chromePath;
  if (input.headed) cliOpts.headed = true;
  if (input.slowMoMs && input.slowMoMs > 0) cliOpts.slowMoMs = input.slowMoMs;
  if (input.verbose || input.headed) cliOpts.verbose = true;

  const report = await runSpec(spec, cliOpts, { cwd, ...(input.signal ? { signal: input.signal } : {}) });

  // 5. Specialized QA engines
  let engineResults: EngineResult[] = [];
  if (input.engines.length > 0 && report.verdict !== 'BLOCKED' && report.verdict !== 'ERROR') {
    const routes = input.routes?.length
      ? input.routes
      : knowledgeGraph?.discoveredRoutes?.length
        ? knowledgeGraph.discoveredRoutes.slice(0, 5)
        : inventory?.routes?.length
          ? [...new Set(inventory.routes.slice(0, 5).map((r) => r.path))]
          : ['/'];
    engineResults = await runSpecializedEngines({
      baseUrl: spec.baseUrl,
      routes,
      engines: input.engines,
      allowHosts: input.allowHosts,
      outDir: input.outDir,
      ...(input.approveBaselines !== undefined ? { approveBaselines: input.approveBaselines } : {}),
      ...(input.responsiveFullMatrix !== undefined ? { responsiveFullMatrix: input.responsiveFullMatrix } : {}),
      ...(input.visualDiffThresholdPct !== undefined ? { visualDiffThresholdPct: input.visualDiffThresholdPct } : {}),
      ...(input.perfBudget ? { perfBudget: input.perfBudget } : {}),
      ...(input.locale ? { locale: input.locale } : {}),
      ...(input.timezone ? { timezone: input.timezone } : {}),
      ...(input.chromePath ? { chromePath: input.chromePath } : {}),
      noSandbox: input.noSandbox,
      ...(input.headed ? { headed: true } : {}),
      settleTimeoutMs: input.settleTimeoutMs,
      redactor,
      cwd,
    });
    writeAtomic(path.join(input.outDir, 'engines.json'), JSON.stringify(redactor.redactJson(engineResults), null, 2) + '\n');
  }

  // 6. Defect verification & deduplication (deterministic!)
  const prevFps = learning.getPreviousFingerprints();
  const defects = redactor.redactJson(extractAndVerifyDefects(report.flows, engineResults, prevFps));
  const defectsPath = path.join(input.outDir, 'defects.json');
  writeAtomic(defectsPath, JSON.stringify(defects, null, 2) + '\n');
  writeAtomic(path.join(input.outDir, 'defects.csv'), redactor.redactText(defectsToCsv(defects)));

  // 7. Continuous learning (never weakens verdict!)
  const delta = learning.computeDelta(report, defects);
  if (input.learn) learning.recordRun(report, defects);

  // 8. Consistent multi-format reports (JSON / Markdown / HTML)
  const { jsonPath, mdPath } = writeReportFiles(input.outDir, report);
  const htmlPath = path.join(input.outDir, 'report.html');
  if (format === 'all' || format === 'html') {
    const html = renderHtmlReport(report, {
      projectMeta: {
        ...gitMeta,
        mode,
        browser: browserName,
        role: input.role ?? 'anonymous',
        locale: input.locale ?? 'default',
        timezone: input.timezone ?? 'system',
        correlationId: logger.correlationId,
      },
      engines: engineResults,
      defects,
      delta,
      ...(knowledgeGraph ? { knowledgeGraph } : {}),
      ...(plan ? { traceabilityGaps: plan.traceabilityGaps } : {}),
    });
    writeAtomic(htmlPath, redactor.redactText(html));
  }

  logger.audit('pipeline.complete', { verdict: report.verdict, exitCode: report.exitCode, defects: defects.length, engines: engineResults.length });

  const out: OrchestratorOutput = {
    report,
    engineResults,
    defects,
    delta,
    paths: { jsonPath, mdPath, htmlPath, defectsPath },
  };
  if (inventory) out.inventory = inventory;
  if (knowledgeGraph) out.knowledgeGraph = knowledgeGraph;
  if (plan) out.plan = plan;
  return out;
}
