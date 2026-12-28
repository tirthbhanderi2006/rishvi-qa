import fs from 'node:fs';
import path from 'node:path';
import { extractAndVerifyDefects, type DefectRecord } from './defects.js';
import { runSpecializedEngines, type EngineName, type EngineResult } from './engines.js';
import { renderHtmlReport } from './html-report.js';
import { discoverRepository, type AppInventory } from './intelligence.js';
import { LearningStore, type RegressionDelta } from './learning.js';
import { buildTestPlan, type TestPlan } from './planner.js';
import { Redactor } from './redact.js';
import { writeReportFiles, type QaReport } from './report.js';
import { runSpec } from './runner.js';
import { loadSpecFile, type CliOptions, type QaSpec } from './spec.js';

export interface OrchestratorInput {
  baseUrl?: string;
  repoPath?: string;
  diffRef?: string;
  flowsPath?: string;
  outDir: string;
  allowHosts: string[];
  uploadDir?: string;
  session?: string;
  engines: EngineName[];
  approveBaselines?: boolean;
  learn: boolean;
  viewports: CliOptions['viewports'];
  stepTimeoutMs: number;
  commandTimeoutMs: number;
  settleTimeoutMs: number;
  retries: number;
  chromePath?: string;
  noSandbox: boolean;
  signal?: AbortSignal;
  cwd?: string;
}

export interface OrchestratorOutput {
  inventory?: AppInventory;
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

export async function runPlatformPipeline(input: OrchestratorInput): Promise<OrchestratorOutput> {
  const cwd = input.cwd ?? process.cwd();
  const learning = new LearningStore(cwd);
  const redactor = new Redactor();

  // 1. Intelligence (optional static repo discovery)
  let inventory: AppInventory | undefined;
  if (input.repoPath) {
    inventory = discoverRepository(input.repoPath, {
      ...(input.diffRef ? { diffRef: input.diffRef } : {}),
    });
    writeAtomic(path.join(input.outDir, 'inventory.json'), JSON.stringify(inventory, null, 2) + '\n');
  }

  // 2. Planning / Flow loading
  let spec: QaSpec;
  let plan: TestPlan | undefined;
  if (input.flowsPath) {
    spec = loadSpecFile(path.resolve(input.flowsPath));
  } else if (inventory && input.baseUrl) {
    plan = buildTestPlan(inventory, { baseUrl: input.baseUrl, learning });
    spec = plan.spec;
    writeAtomic(path.join(input.outDir, 'plan.json'), JSON.stringify(plan, null, 2) + '\n');
  } else {
    throw new Error('provide either --flows <flows.json> or both --repo <path> and --url <baseUrl>');
  }

  for (const flow of spec.flows) {
    for (const step of flow.steps) {
      if ((step.kind === 'fill' || step.kind === 'expectValue') && step.envName) {
        redactor.registerSecret(process.env[step.envName]);
      }
    }
  }

  // 3. Functional raw-CDP execution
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

  const report = await runSpec(spec, cliOpts, { cwd, ...(input.signal ? { signal: input.signal } : {}) });

  // 4. Specialized QA engines (only if run wasn't blocked/errored at preflight)
  let engineResults: EngineResult[] = [];
  if (input.engines.length > 0 && report.verdict !== 'BLOCKED' && report.verdict !== 'ERROR') {
    const routes = inventory
      ? [...new Set(inventory.routes.slice(0, 5).map((r) => r.path))]
      : ['/'];
    engineResults = await runSpecializedEngines({
      baseUrl: spec.baseUrl,
      routes: routes.length > 0 ? routes : ['/'],
      engines: input.engines,
      allowHosts: input.allowHosts,
      outDir: input.outDir,
      ...(input.approveBaselines !== undefined ? { approveBaselines: input.approveBaselines } : {}),
      ...(input.chromePath ? { chromePath: input.chromePath } : {}),
      noSandbox: input.noSandbox,
      settleTimeoutMs: input.settleTimeoutMs,
      redactor,
      cwd,
    });
    writeAtomic(path.join(input.outDir, 'engines.json'), JSON.stringify(redactor.redactJson(engineResults), null, 2) + '\n');
  }

  // 5. Defect verification & deduplication
  const defects = redactor.redactJson(extractAndVerifyDefects(report.flows, engineResults));
  const defectsPath = path.join(input.outDir, 'defects.json');
  writeAtomic(defectsPath, JSON.stringify(defects, null, 2) + '\n');

  // 6. Learning delta & optional history persistence (never weakens verdict!)
  const delta = learning.computeDelta(report, defects);
  if (input.learn) {
    learning.recordRun(report, defects);
  }

  // 7. Write Markdown, JSON, and self-contained HTML reports
  const { jsonPath, mdPath } = writeReportFiles(input.outDir, report);
  const htmlPath = path.join(input.outDir, 'report.html');
  const html = renderHtmlReport(report, {
    engines: engineResults,
    defects,
    delta,
    ...(plan ? { traceabilityGaps: plan.traceabilityGaps } : {}),
  });
  writeAtomic(htmlPath, redactor.redactText(html));

  const out: OrchestratorOutput = {
    report,
    engineResults,
    defects,
    delta,
    paths: { jsonPath, mdPath, htmlPath, defectsPath },
  };
  if (inventory) out.inventory = inventory;
  if (plan) out.plan = plan;
  return out;
}
