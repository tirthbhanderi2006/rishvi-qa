# rishvi-qa

Evidence-based UI QA Antigravity plugin over **raw Chrome DevTools Protocol (CDP)** — no Playwright, Puppeteer, or Selenium.

Ships as a copyable plugin with a single self-contained bundled runner (`skills/ui-qa/scripts/qa.mjs`). No `npm install` or `node_modules` is needed at runtime.

## Requirements

- **Node.js 22+**
- A locally installed Chromium-based browser (auto-detected in order): **Brave Browser**, **Google Chrome**, **Microsoft Edge**, or **Chromium** — or pass `--chrome <path>` / `CHROME_PATH=<path>`.
- On Linux CI / containers that require disabling the browser sandbox, set `QA_NO_SANDBOX=1` or pass `--no-sandbox`.

## Using the Plugin (no install required)

Copy `rishvi-qa/plugin.json` and `rishvi-qa/skills/` into your workspace or plugin directory, then run:

```bash
node rishvi-qa/skills/ui-qa/scripts/qa.mjs qa/flows.json
```

Common flags:

| Flag | Purpose |
| --- | --- |
| `--out <dir>` | Report output directory (default: `qa-report`) |
| `--allow <host>` | Approve an extra hostname (repeatable; `localhost` and `127.0.0.1` are always allowed) |
| `--upload-dir <dir>` | Allowed root directory for `upload` steps (default: `./qa`) |
| `--session <name>` | Restore a saved login session snapshot for all flows |
| `--viewport desktop\|mobile\|both` | Viewports to run (default: `both`) |
| `--timeout <ms>` | Step condition timeout (default: `8000`) |
| `--settle-timeout <ms>` | Angular/network quiescence timeout (default: `10000`) |
| `--retries <n>` | Retry count for failed flows (default: `1`; `FLAKY` preserves first-attempt evidence) |
| `--chrome <path>` | Explicit browser binary path (or set `CHROME_PATH`) |
| `--headed` | Show the real browser window and live step logs while testing (or set `QA_HEADED=1`) |
| `--slow-mo <ms>` | Pause between steps in milliseconds for visual debugging (or set `QA_SLOW_MO=500`) |
| `--verbose` | Stream step-by-step PASS/FAIL logs live even in headless mode (or set `QA_VERBOSE=1`) |
| `--no-sandbox` | Pass `--no-sandbox` to the browser (or set `QA_NO_SANDBOX=1`) |

Outputs: `qa-report/report.md`, `qa-report/report.json`, and per-flow/attempt PNG screenshots.

### Exit codes & verdicts

| Verdict | Exit | Meaning |
| --- | --- | --- |
| `PASS` | `0` | All flows passed; no blocking issues or unexpected API 4xx |
| `PARTIAL` | `1` | Non-critical flow (`"critical": false`) `FAIL`/`FLAKY`, or unexpected API 4xx |
| `FAIL` | `1` | Critical flow `FAIL`/`FLAKY`, uncaught JS/Angular exception, or HTTP 5xx |
| `BLOCKED` | `2` | Disallowed host/redirect, app unreachable, cancelled, or session lock contention |
| `ERROR` | `3` | Invalid CLI/spec config, browser launch failure, or browser crash |

See [rishvi-qa/skills/ui-qa/SKILL.md](rishvi-qa/skills/ui-qa/SKILL.md) for the full `flows.json` format (including `check`/`uncheck`, `hover`, `scroll`, `upload`, `goBack`/`reload`, `expectNotText`, `expectValue`, `expectHidden`, `expectDisabled`, `expectCount`, `assertApi`, `expectedResponses`, native `<select>`, and saved sessions).

### Platform Subcommands (v0.3)

Alongside `node rishvi-qa/skills/ui-qa/scripts/qa.mjs qa/flows.json`, the single bundle also exposes:

```bash
# Static Angular / .NET route, form, endpoint & git-diff discovery
node rishvi-qa/skills/ui-qa/scripts/qa.mjs discover --repo . --diff origin/main..HEAD --out qa-report/inventory.json

# Risk-prioritized test plan & draft flows.json (uses historical learning boosts)
node rishvi-qa/skills/ui-qa/scripts/qa.mjs plan --repo . --url http://localhost:4200 --out qa/flows.json

# Specialized raw-CDP engines: a11y, responsive, performance, security, visual, network, data-integrity, localization
node rishvi-qa/skills/ui-qa/scripts/qa.mjs engines --url http://localhost:4200 --routes /,/login --engines a11y,responsive,performance,security,visual,network,data-integrity,localization --full-responsive --approve-baselines

# Autonomous exploration (zero manual flows.json needed!)
node rishvi-qa/skills/ui-qa/scripts/qa.mjs explore --url http://localhost:4200 --max-steps 20 --max-depth 2 --out qa-report

# Full orchestrated pipeline: discover/explore/plan → execute → engines → defect verification → learning → JSON/MD/HTML/CSV report
node rishvi-qa/skills/ui-qa/scripts/qa.mjs run --mode autonomous --url http://localhost:4200 --engines a11y,responsive,performance,security,visual,network,data-integrity,localization --full-responsive --learn --out qa-report
```

- **Architecture:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Schemas:** [schemas/project-contract.v1.json](schemas/project-contract.v1.json), [schemas/qa-report.v1.json](schemas/qa-report.v1.json), [schemas/defect.v1.json](schemas/defect.v1.json), [schemas/knowledge-graph.v1.json](schemas/knowledge-graph.v1.json)
- **Example Contract:** [examples/project-contract.example.json](examples/project-contract.example.json)
- **CI/CD templates:** [ci-templates/github-actions-ui-qa.yml](ci-templates/github-actions-ui-qa.yml), [ci-templates/gitlab-ci-ui-qa.yml](ci-templates/gitlab-ci-ui-qa.yml), [ci-templates/azure-pipelines-ui-qa.yml](ci-templates/azure-pipelines-ui-qa.yml)
- **Browser support matrix:** Chromium / Google Chrome / Brave / Edge are natively supported via raw CDP. Firefox (`FIREFOX_BIDI_URL`) and Safari (`SAFARI_WEBDRIVER_URL`) expose adapter interfaces without Playwright/Puppeteer/Selenium and report `UNSUPPORTED` locally when no external endpoint is configured.
- **Additional CLI flags:** `--mode autonomous|guided|combined`, `--routes /a,/b`, `--browser chromium|chrome|brave|edge|firefox|safari`, `--locale ar-SA`, `--timezone Asia/Riyadh`, `--role admin`, `--max-steps <n>`, `--max-depth <n>`, `--max-load-ms <n>`, `--max-ttfb-ms <n>`, `--max-api-latency-ms <n>`, `--visual-threshold <pct>`, `--full-responsive`, `--fail-on-perf-budget`, `--report-format all|html|json|md`, `--headed`, `--slow-mo <ms>`, `--verbose`.
- **Honest boundaries:** Learning (`.rishvi-qa/history.json`, checksummed v2 with rollback & audit trail) only reprioritizes routes and surfaces regression deltas — it never weakens verdicts or deletes failures. Passive security checks, browser perf timings, and automated a11y rules do not replace penetration tests, distributed load tests, or manual WCAG audits.

## Development Setup (from a fresh clone)

```bash
cd rishvi-qa

# 1. Install plugin dependencies & build the self-contained bundle
npm ci
npm run typecheck
npm run build

# 2. Install Angular 19 fixture dependencies & build BOTH the Angular app and mock API server
npm --prefix fixtures/angular-app ci
npm run fixture:build
# (Equivalent to: npm --prefix fixtures/angular-app run build:all)
```

> **Important:** Always run `npm run fixture:build` (or `npm --prefix fixtures/angular-app run build:all`) before running integration tests or evaluation scripts. Running only `ng build` skips compiling `fixtures/angular-app/dist/server/api-server.mjs`, which causes browser tests to fail.

## Running Tests & Evaluations

```bash
# Unit tests (fast; no browser needed except cdp.test.mjs loopback WS mock)
npm run test:unit

# Real-browser integration suite (launches Brave/Chrome/Edge/Chromium against fixture)
npm run test:integration
# With no-sandbox environments:
QA_NO_SANDBOX=1 npm run test:integration

# Full suite (typecheck + build + unit + integration)
npm test

# 5-repeat script evaluation against the planted-bug Angular fixture
npm run eval:script

# Create 3 isolated whole-skill evaluation sandboxes (outside the repo by default!)
node evaluation/setup-sandboxes.mjs
# Override destination with EVAL_SANDBOX_DIR=/path/outside/repo

# Run the fixture server manually for agent trials
npm --prefix fixtures/angular-app start

# Grade completed agent trials
node evaluation/grade-skill-eval.mjs
```

## Security Notes & Limitations

- **Navigation guard:** All top-level navigations (`goto`, redirects, link clicks, popups) are intercepted via CDP `Fetch.enable` and blocked before requests leave the browser for non-allowlisted hosts.
- **Redaction:** Values passed via `$ENV:NAME`, sensitive URL query params (`token`, `code`, `password`, `key`, etc.), and `Authorization`/`Cookie` headers are redacted to `[REDACTED]` in text reports, logs, traces, and URLs. Binary PNG screenshots are **not** text-redacted.
- **Saved session files:** Stored at `.rishvi-qa/sessions/<name>.json` (gitignored, never inside `qa-report/`).
  - On **macOS / Linux**, directories are set to `0700` and snapshot/lock files to `0600`.
  - On **Windows**, POSIX mode bits (`0600`) do **not** restrict NTFS access. The runner applies a best-effort `icacls` ACL removing inheritance and granting access only to the current user (`%USERNAME%`). If `icacls` fails or is restricted by policy, protection falls back to your Windows user profile directory ACL — avoid running saved sessions in shared writable directories on Windows.
