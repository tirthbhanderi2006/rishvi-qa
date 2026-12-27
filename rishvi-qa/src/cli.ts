import { writeReportFiles } from './report.js';
import { runSpec } from './runner.js';
import { ConfigError, loadSpecFile, parseCliArgs } from './spec.js';

async function main(): Promise<void> {
  const controller = new AbortController();
  const onSignal = (sig: NodeJS.Signals) => {
    process.stderr.write(`BLOCKED: received ${sig}, cancelling run and cleaning up...\n`);
    controller.abort();
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);

  try {
    const opts = parseCliArgs(process.argv.slice(2));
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
    if (err instanceof ConfigError) {
      process.stderr.write(`ERROR: ${msg}\n`);
      process.exitCode = 3;
    } else {
      process.stderr.write(`ERROR: ${msg}\n`);
      process.exitCode = 3;
    }
  } finally {
    process.removeListener('SIGINT', onSignal);
    process.removeListener('SIGTERM', onSignal);
  }
}

void main();
