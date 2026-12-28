import type { DefectRecord } from './defects.js';
import type { EngineResult } from './engines.js';
import type { RegressionDelta } from './learning.js';
import type { QaReport } from './report.js';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function badgeColor(status: string): string {
  if (status === 'PASS' || status === 'VERIFIED') return '#1e7e34';
  if (status === 'WARN' || status === 'PARTIAL' || status === 'UNCONFIRMED') return '#b7791f';
  if (status === 'FAIL' || status === 'ERROR') return '#c53030';
  return '#4a5568';
}

export interface HtmlReportExtras {
  engines?: EngineResult[];
  defects?: DefectRecord[];
  delta?: RegressionDelta;
  traceabilityGaps?: string[];
}

export function renderHtmlReport(report: QaReport, extras: HtmlReportExtras = {}): string {
  const engines = extras.engines ?? [];
  const defects = extras.defects ?? [];
  const delta = extras.delta;
  const gaps = extras.traceabilityGaps ?? [];

  const engineCards = engines
    .map(
      (e) => `<div class="card">
        <div class="row"><strong>${esc(e.engine.toUpperCase())}</strong> · <span>${esc(e.route)}</span>
          <span class="badge" style="background:${badgeColor(e.status)}">${esc(e.status)}</span>
        </div>
        <div class="muted">${e.findings.length} finding(s) · ${e.durationMs}ms</div>
        ${e.findings.length > 0
          ? `<ul>${e.findings.slice(0, 8).map((f) => `<li><b>${esc(f.rule)}</b> (${esc(f.severity)}): ${esc(f.message)}</li>`).join('')}</ul>`
          : '<div class="muted">No issues reported.</div>'}
      </div>`,
    )
    .join('\n');

  const defectRows = defects
    .map(
      (d) => `<tr>
        <td><code>${esc(d.fingerprint)}</code></td>
        <td><span class="badge" style="background:${badgeColor(d.verificationStatus)}">${esc(d.verificationStatus)}</span></td>
        <td>${esc(d.category)}</td>
        <td>${esc(d.severity)}</td>
        <td>${esc(d.route)}</td>
        <td>${esc(d.title)}<br/><span class="muted">${esc(d.actual.slice(0, 220))}</span></td>
        <td>${d.occurrenceCount}</td>
      </tr>`,
    )
    .join('\n');

  const flowRows = report.flows
    .map((f) => {
      const shots = f.artifacts
        .map((a) => `<a href="${esc(a.file)}" target="_blank">${esc(a.kind === 'failure-screenshot' ? 'failure' : `a${a.attempt}`)}</a>`)
        .join(' ');
      return `<tr>
        <td><span class="badge" style="background:${badgeColor(f.status)}">${esc(f.status)}</span></td>
        <td>${esc(f.name)}</td>
        <td>${esc(f.viewport)}</td>
        <td>${f.critical ? 'critical' : 'non-critical'}</td>
        <td>${esc(f.error ?? '—')}</td>
        <td>${shots || '—'}</td>
      </tr>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Rishvi QA Report — ${esc(report.verdict)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; background: #f4f6f9; color: #1a202c; }
    .wrap { max-width: 1120px; margin: 0 auto; padding: 24px; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; background: #102a43; color: #fff; padding: 18px 24px; border-radius: 10px; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 999px; color: #fff; font-size: 12px; font-weight: 600; }
    .verdict { font-size: 18px; padding: 6px 14px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin: 18px 0; }
    .stat { background: #fff; border: 1px solid #d9e2ec; border-radius: 8px; padding: 14px; }
    .stat .num { font-size: 24px; font-weight: 700; }
    .muted { color: #627d98; font-size: 13px; }
    section { background: #fff; border: 1px solid #d9e2ec; border-radius: 10px; padding: 18px; margin-bottom: 16px; }
    h2 { margin-top: 0; font-size: 17px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: top; }
    .card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 10px; }
    .row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    code { background: #edf2f7; padding: 1px 4px; border-radius: 4px; font-size: 12px; }
    ul { margin: 8px 0 0; padding-left: 20px; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <div style="font-size:20px;font-weight:700">Rishvi AI QA Report</div>
        <div style="opacity:.85;font-size:13px">${esc(report.baseUrl)} · ${esc(report.timestamp)} · ${report.durationMs}ms</div>
      </div>
      <span class="badge verdict" style="background:${badgeColor(report.verdict)}">${esc(report.verdict)} (exit ${report.exitCode})</span>
    </header>

    <div class="grid">
      <div class="stat"><div class="num">${report.summary.passed}/${report.summary.totalRuns}</div><div class="muted">Flows Passed</div></div>
      <div class="stat"><div class="num">${report.summary.failed}</div><div class="muted">Failed</div></div>
      <div class="stat"><div class="num">${report.summary.flaky}</div><div class="muted">Flaky</div></div>
      <div class="stat"><div class="num">${defects.length}</div><div class="muted">Unique Defects</div></div>
      <div class="stat"><div class="num">${engines.length}</div><div class="muted">Engine Checks</div></div>
    </div>

    ${delta ? `<section><h2>Regression Delta</h2>
      <div class="muted">Compared to: ${esc(delta.comparedToTimestamp ?? 'first recorded run')}</div>
      <ul>
        <li>Newly failing flows: ${delta.newlyFailingFlows.length > 0 ? esc(delta.newlyFailingFlows.join(', ')) : 'none'}</li>
        <li>Newly passing flows: ${delta.newlyPassingFlows.length > 0 ? esc(delta.newlyPassingFlows.join(', ')) : 'none'}</li>
        <li>Recurring defect fingerprints: ${delta.recurringDefects.length} · New: ${delta.newDefects.length} · Resolved: ${delta.resolvedDefects.length}</li>
      </ul>
    </section>` : ''}

    <section>
      <h2>Functional Flows</h2>
      <table>
        <thead><tr><th>Status</th><th>Flow</th><th>Viewport</th><th>Priority</th><th>Error</th><th>Screenshots</th></tr></thead>
        <tbody>${flowRows || '<tr><td colspan="6" class="muted">No functional flows executed.</td></tr>'}</tbody>
      </table>
    </section>

    ${defects.length > 0 ? `<section>
      <h2>Verified &amp; Deduplicated Defects</h2>
      <table>
        <thead><tr><th>Fingerprint</th><th>Status</th><th>Category</th><th>Severity</th><th>Route</th><th>Details</th><th>Count</th></tr></thead>
        <tbody>${defectRows}</tbody>
      </table>
    </section>` : ''}

    ${engines.length > 0 ? `<section><h2>Specialized QA Engines</h2>${engineCards}</section>` : ''}

    ${gaps.length > 0 ? `<section><h2>Traceability Gaps</h2><ul>${gaps.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></section>` : ''}

    <section>
      <h2>Not Tested &amp; Limitations</h2>
      <ul>${report.notTested.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
    </section>
  </div>
</body>
</html>
`;
}
