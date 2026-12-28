import type { ApplicationKnowledgeGraph } from './autonomous.js';
import type { DefectRecord } from './defects.js';
import type { EngineResult, ViewportCoverageCell } from './engines.js';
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
  projectMeta?: { commit?: string; branch?: string; environment?: string; mode?: string; browser?: string; role?: string; locale?: string; timezone?: string; correlationId?: string };
  engines?: EngineResult[];
  defects?: DefectRecord[];
  delta?: RegressionDelta;
  knowledgeGraph?: ApplicationKnowledgeGraph;
  traceabilityGaps?: string[];
  unsupported?: string[];
}

export function renderHtmlReport(report: QaReport, extras: HtmlReportExtras = {}): string {
  const engines = extras.engines ?? [];
  const defects = extras.defects ?? [];
  const delta = extras.delta;
  const kg = extras.knowledgeGraph;
  const gaps = extras.traceabilityGaps ?? [];
  const meta = extras.projectMeta ?? {};
  const unsupported = extras.unsupported ?? [
    'Firefox / Safari native execution (external BiDi/WebDriver endpoint required)',
    'Real physical mobile/tablet hardware verification',
    'Distributed load/stress testing (k6/Locust/JMeter adapters provided)',
    'Manual WCAG 2.2 AA review and screen-reader audits',
    'Active penetration testing / OWASP ZAP exploitation',
  ];

  const matrixCells: ViewportCoverageCell[] = engines.flatMap((e) => e.coverageMatrix ?? []);
  const matrixRows = matrixCells
    .map(
      (c) => `<tr>
        <td><code>${esc(c.route)}</code></td>
        <td>${esc(c.viewport)} (${c.width}×${c.height})</td>
        <td><span class="badge" style="background:${badgeColor(c.status)}">${esc(c.status)}</span></td>
        <td>${esc(c.issues.join('; ') || '—')}</td>
      </tr>`,
    )
    .join('\n');

  const engineCards = engines
    .map((e) => {
      const bp = e.breakpoints?.length
        ? `<div class="muted">Breakpoints: ${e.breakpoints.map((b) => `${b.fromWidth}→${b.toWidth}px (${esc(b.changes.join(', '))})`).join(' · ')}</div>`
        : '';
      return `<div class="card">
        <div class="row"><strong>${esc(e.engine.toUpperCase())}</strong> · <span>${esc(e.route)}</span>
          <span class="badge" style="background:${badgeColor(e.status)}">${esc(e.status)}</span>
        </div>
        <div class="muted">${e.findings.length} finding(s) · ${e.durationMs}ms · Metrics: ${esc(JSON.stringify(e.metrics))}</div>
        ${bp}
        ${e.findings.length > 0
          ? `<ul>${e.findings.slice(0, 12).map((f) => `<li><b>${esc(f.rule)}</b> (${esc(f.severity)}): ${esc(f.message)}</li>`).join('')}</ul>`
          : '<div class="muted">No issues reported.</div>'}
      </div>`;
    })
    .join('\n');

  const defectRows = defects
    .map(
      (d) => `<tr>
        <td><code>${esc(d.fingerprint)}</code></td>
        <td><span class="badge" style="background:${badgeColor(d.verificationStatus)}">${esc(d.verificationStatus)}</span></td>
        <td>${esc(d.regressionStatus)}</td>
        <td>${esc(d.category)}</td>
        <td>${esc(d.severity)}</td>
        <td>${Math.round(d.confidence * 100)}%</td>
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
  <title>Rishvi AI QA Report — ${esc(report.verdict)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; background: #f4f6f9; color: #1a202c; }
    .wrap { max-width: 1180px; margin: 0 auto; padding: 24px; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; background: #102a43; color: #fff; padding: 18px 24px; border-radius: 10px; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 999px; color: #fff; font-size: 12px; font-weight: 600; }
    .verdict { font-size: 18px; padding: 6px 14px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin: 18px 0; }
    .stat { background: #fff; border: 1px solid #d9e2ec; border-radius: 8px; padding: 14px; }
    .stat .num { font-size: 24px; font-weight: 700; }
    .muted { color: #627d98; font-size: 13px; }
    section { background: #fff; border: 1px solid #d9e2ec; border-radius: 10px; padding: 18px; margin-bottom: 16px; overflow-x: auto; }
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
      <div class="stat"><div class="num">${kg ? kg.discoveredRoutes.length : '—'}</div><div class="muted">Routes Discovered</div></div>
    </div>

    <section>
      <h2>Run Context &amp; Environment</h2>
      <div class="muted">
        Mode: <code>${esc(meta.mode ?? 'guided')}</code> ·
        Browser: <code>${esc(meta.browser ?? report.browser ?? 'chromium')}</code> ·
        Role: <code>${esc(meta.role ?? 'anonymous')}</code> ·
        Locale: <code>${esc(meta.locale ?? 'default')}</code> ·
        Timezone: <code>${esc(meta.timezone ?? 'system')}</code> ·
        Commit: <code>${esc(meta.commit ?? 'unknown')}</code> ·
        Branch: <code>${esc(meta.branch ?? 'unknown')}</code> ·
        Correlation ID: <code>${esc(meta.correlationId ?? 'n/a')}</code>
      </div>
    </section>

    ${kg ? `<section>
      <h2>Discovered Application Routes &amp; Workflows</h2>
      <div class="muted">Steps: ${kg.stats.stepsExecuted}/${kg.stats.maxSteps} · Max depth: ${kg.stats.maxDepth} · Skipped destructive: ${kg.stats.skippedDestructiveCount} · APIs observed: ${kg.observedApis.length}</div>
      <p><b>Routes:</b> ${kg.discoveredRoutes.map((r) => `<code>${esc(r)}</code>`).join(' ') || 'none'}</p>
      <p><b>Workflows:</b> ${kg.workflows.length > 0 ? esc(kg.workflows.map((w) => w.name).join('; ')) : 'none'}</p>
    </section>` : ''}

    ${delta ? `<section>
      <h2>Historical Comparison &amp; Recommended Next Actions</h2>
      <div class="muted">Compared to: ${esc(delta.comparedToTimestamp ?? 'first recorded run')}</div>
      <ul>
        <li>Newly failing flows: ${delta.newlyFailingFlows.length > 0 ? esc(delta.newlyFailingFlows.join(', ')) : 'none'}</li>
        <li>Newly passing flows: ${delta.newlyPassingFlows.length > 0 ? esc(delta.newlyPassingFlows.join(', ')) : 'none'}</li>
        <li>Recurring defects: ${delta.recurringDefects.length} · New: ${delta.newDefects.length} · Resolved: ${delta.resolvedDefects.length}</li>
        ${delta.recommendedScenarios.map((r) => `<li><b>Recommended:</b> ${esc(r)}</li>`).join('')}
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
        <thead><tr><th>Fingerprint</th><th>Verification</th><th>Regression</th><th>Category</th><th>Severity</th><th>Confidence</th><th>Route</th><th>Details</th><th>Count</th></tr></thead>
        <tbody>${defectRows}</tbody>
      </table>
    </section>` : ''}

    ${engines.length > 0 ? `<section><h2>Specialized QA Engines</h2>${engineCards}</section>` : ''}

    ${matrixRows ? `<section>
      <h2>Route × Viewport Coverage Matrix</h2>
      <table>
        <thead><tr><th>Route</th><th>Viewport</th><th>Status</th><th>Issues</th></tr></thead>
        <tbody>${matrixRows}</tbody>
      </table>
    </section>` : ''}

    ${gaps.length > 0 ? `<section><h2>Requirement Traceability Gaps</h2><ul>${gaps.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></section>` : ''}

    <section>
      <h2>Unsupported Capabilities &amp; Limitations</h2>
      <ul>
        ${unsupported.map((u) => `<li>${esc(u)}</li>`).join('')}
        ${report.notTested.map((n) => `<li>${esc(n)}</li>`).join('')}
      </ul>
    </section>
  </div>
</body>
</html>
`;
}
