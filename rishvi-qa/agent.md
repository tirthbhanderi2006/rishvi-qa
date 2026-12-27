# rishvi-qa — Production-Grade Antigravity Plugin Plan

Status: **Approved, not yet implemented**

## Scope and constraints

- Build only the **Antigravity plugin** in `rishvi-ai-qa/rishvi-qa/`.
- **TypeScript only** (ESM, strict) with `ws`; Node 22+.
- **Raw Chrome DevTools Protocol (CDP) over WebSocket only** — no Playwright, Puppeteer, or Selenium.
- No Python, database, queue, object storage, dashboard, or containers.
- Preserve the existing plugin contract: `plugin.json`, `skills/ui-qa/SKILL.md`, `qa/flows.json` → `qa-report/`. Keep changes additive where possible.
- The plugin must work after copying the folder (built files shipped; no `npm install` at runtime).

## Layout

TypeScript source is compiled and bundled with `esbuild` into the shipped `skills/ui-qa/scripts/qa.mjs` entrypoint. Runtime dependency: `ws` (bundled). Tests run on Node's built-in test runner against compiled output.

```
rishvi-qa/
├── agent.md                         # this plan
├── plugin.json
├── package.json
├── tsconfig.json
├── skills/ui-qa/
│   ├── SKILL.md                     # updated syntax, sessions, waits
│   └── scripts/qa.mjs               # built, self-contained bundle (committed)
├── src/
│   ├── cli.ts                       # args, exit codes
│   ├── spec.ts                      # flow/spec validation
│   ├── policy.ts                    # allowlist + URL/DNS/redirect decisions
│   ├── redact.ts                    # secret registry + redactor
│   ├── settle.ts                    # Angular network/DOM quiescence tracker
│   ├── report.ts                    # report model, report.md, report.json, verdict
│   ├── cdp.ts                       # raw CDP client: correlation, timeouts, close/crash
│   ├── browser.ts                   # Chrome launch, session snapshot, cleanup
│   └── runner.ts                    # flow execution, actions, guards, evidence
├── tests/                           # unit + real-Chrome integration
├── fixtures/angular-app/            # small Angular app + tiny TS mock API
└── evaluation/                      # ground truth, sandboxes, grader, results
```

Modules are split only where a test needs an isolated seam (args/spec validation, URL policy, redaction, settle tracking, session encode/decode, verdict/report). CDP, browser and runner stay close together.

## 1. Bugs in `qa.mjs` to fix — each with a regression test

| # | Bug in current `qa.mjs` | Fix | Regression test |
|---|---|---|---|
| 1 | **CLI/input crashes**: spec assumed to be `args[0]` (flags before it break); missing spec, malformed JSON, missing `baseUrl`/`steps`, unknown step types crash or are counted as product `FAIL` | Strict arg and spec validation before Chrome launches; config errors exit `ERROR` (3) with a clear message | Arg order, missing spec, bad JSON, unknown step, missing fields |
| 2 | **Non-string `fill` values** crash at `v[1].startsWith(...)` | Normalize or reject values during validation | Fill number / boolean / null |
| 3 | **Leaked Chrome + temp profile on abort**: `die()` inside `resolve()` calls `process.exit`, skipping `finally`; launch timeout path throws after spawning Chrome | One lifecycle owner; errors throw to top-level cleanup; launch watches for early Chrome exit and port timeout; handle SIGINT/SIGTERM | Fake Chrome exiting immediately; policy block mid-run; SIGTERM during slow flow → no process or temp dir left |
| 4 | **Preflight `fetch(baseUrl)` follows redirects outside the allowlist** and uses GET | Manual redirect handling; validate every hop before requesting it | Allowlisted server 302s to a second local server on a non-allowlisted host → second server receives zero requests, verdict `BLOCKED` |
| 5 | **Allowlist only checked in `goto`** — redirects, link clicks, history and popups can leave approved hosts | Central navigation guard on every top-level navigation, including click-triggered and new-tab navigations; abort flow as `BLOCKED` with evidence; keep SPA same-origin route changes allowed | Redirect to disallowed host blocked with zero hits to target; click to disallowed host blocked; allowed redirect + SPA navigation pass |
| 6 | **Browser crash/WS close hangs**: pending CDP commands are never rejected, so a dead browser shows as an 8–15s timeout and flow `FAIL` | Reject in-flight commands on socket close/Chrome exit; classify as run-level `ERROR` | Kill Chrome mid-flow → prompt `ERROR` with reason, no hang, no orphan |
| 7 | **`until()` swallows real errors** (`.catch(() => null)`): invalid selector or CDP failure becomes a generic "not met" after 8s | Retry only not-found conditions; propagate hard errors immediately | Invalid selector fails fast with real message; normal waiting still polls |
| 8 | **Artifact filename collisions**: viewport + sanitized flow name overwrites files for `a b` vs `a-b` and across runs | Unique flow/attempt artifact paths + manifest | Colliding names produce separate files, both referenced in `report.json` |
| 9 | **`expectUrl` substring matching** false-passes: `/login` matches `/login-help?next=/login` | Exact path + query match for `/...` expectations; full-URL match otherwise | False-positive cases fail; existing `/login` example passes |
| 10 | **False-alarm verdict**: any 4xx (expected 401, favicon 404) or UI warning turns `PASS` into `PARTIAL`; `FLAKY` loses the first attempt's evidence because the retry overwrites the screenshot | Revised deterministic verdict policy (section 2); keep every attempt with its own evidence | Verdict boundary tests; flaky-once fixture yields `FLAKY`, 2 attempts, first failure evidence preserved |

## 2. Verdict policy

Flows are **critical by default**; only an explicit `"critical": false` makes one non-critical.

| Condition | Verdict |
|---|---|
| Invalid config, browser launch failure/crash, harness error | `ERROR` (exit 3) |
| Host not allowed / app unreachable / cancelled | `BLOCKED` (exit 2) |
| Any critical flow `FAIL` or `FLAKY` | `FAIL` (exit 1) |
| Any uncaught frontend exception | `FAIL` |
| Any unexpected HTTP 5xx | `FAIL` |
| Any non-critical flow (`critical: false`) `FAIL` or `FLAKY` | `PARTIAL` (exit 1) |
| Any **unexpected API 4xx** (XHR/Fetch), even if all flows pass | `PARTIAL` |
| Non-API 4xx (e.g. favicon) or UI heuristic warnings | Warning only, no verdict change |
| Otherwise | `PASS` (exit 0) |

- Flows declare expected 4xx per endpoint:

  ```json
  "expectedResponses": [
    { "method": "POST", "url": "/api/auth/login", "status": 401 }
  ]
  ```

  Matching uses method + URL path + status. Matched responses are recorded as expected and excluded from the unexpected count; a different status or endpoint still counts. HTTP 5xx is never excludable.
- `FLAKY` keeps the first failed attempt's evidence (retry does not overwrite it) and is treated as a failed flow for verdict purposes.
- A flow with no `expect*` step fails spec validation as `ERROR` rather than producing `NOT VERIFIED`.
- Precedence: run-level `ERROR`/`BLOCKED` → otherwise `FAIL` > `PARTIAL` > `PASS`.
- Tests cover every row, including: expected 401 → `PASS`; same 401 on another endpoint → `PARTIAL`; unexpected API 403 → `PARTIAL`; static 404 → `PASS`; `critical: false` failure → `PARTIAL`; default failure → `FAIL`.

## 3. New capabilities

### Native dropdowns

- New step:
  - `{"select": ["#country", "IN"]}` selects by option value.
  - `{"select": ["#country", {"label": "India"}]}` selects by visible label.
- Sets `HTMLSelectElement` value/selection, fires `input` + `change`, waits for Angular to settle, verifies the selection took effect. Rejects missing, disabled, ambiguous or hidden selects/options.
- Custom dropdowns remain `click` steps.
- Tests: by value, by label, invalid option, disabled select, dependent async update.

### Saved login sessions — explicit snapshot, not persistent profile

Chrome always launches with a fresh temp profile. A named session (`--session <name>` or flow/spec `session`) is a versioned JSON snapshot at `.rishvi-qa/sessions/<name>.json` with `0600` permissions, gitignored, never inside `qa-report/`:

- **Cookies** — captured with `Storage.getCookies` (including session cookies with `expires: -1`), filtered to allowlisted origins and unexpired; restored with `Storage.setCookies` before the first navigation.
- **sessionStorage** — captured per origin at the end of a passing `saveSession` flow; restored with `Page.addScriptToEvaluateOnNewDocument` before any app script runs, because it does not survive browser close and must exist before Angular boots.
- **localStorage** — captured and restored the same way (Angular JWT auth commonly relies on it).
- Values are serialized safely into the injected script; only allowlisted origins are captured/restored.
- A lock prevents concurrent runs on one session; stale locks are recovered. Snapshot contents never appear in reports or logs.
- Tests, each across a full process restart:
  - login authenticated only by a **session cookie**;
  - login authenticated only by **sessionStorage**;
  - login authenticated only by **localStorage**;
  - missing/expired session fails an expectation cleanly;
  - concurrent session use is blocked.

### Waiting for Angular requests

- Track in-flight `XHR`/`Fetch` via CDP `Network` events. After `goto`, actions, and before assertions/screenshots, wait for: page loaded, zero relevant requests for a quiet window, and no DOM mutations for a short window. Use Angular's `getAllAngularTestabilities` when present (dev builds only); never depend on it.
- Ignore WebSockets, EventSource and long-lived streams.
- Bounded by configurable timeout; on timeout fail with pending URLs (redacted), never silently continue.
- Tests: 400ms delayed API, chained requests, debounce, permanently pending request times out cleanly, WebSocket does not block.

### Allowlist on redirects and clicks

- Covered by bug #5: central navigation guard enforced at every navigation boundary, not only `goto`.

### Redaction

- Secret registry built from resolved `$ENV:*` values plus sensitive URL params (token, code, password, key, etc.).
- Redact to `[REDACTED]` before anything is written or printed: `report.md`, `report.json`, stdout/stderr, step traces, error messages, console/exception text and issue URLs.
- Tests: secret echoed into page text, a URL, a console error and a failing assertion message → zero occurrences across all text outputs and logs; replacement marker present.
- Documented limitation: screenshots are binary and not text-redacted (password inputs render masked; other typed values could appear).

### `report.json`

- One report model serializes both `report.md` and `report.json` (versioned `schemaVersion`), so they cannot disagree. Written atomically next to `report.md`.
- Includes run metadata, verdict, per-flow status/attempts/steps, issues with severity (`blocking` / `warning` / `expected`), artifacts and "not tested" list.
- Tests: structure validation, md/json consistency, verdict matches exit code, redaction.

## 4. Copyable plugin packaging

- `esbuild` bundles `src/` + `ws` into one self-contained `skills/ui-qa/scripts/qa.mjs`, shipped in the folder. No `npm install` or `node_modules` needed after copying.
- Optional `ws` native addons (`bufferutil`, `utf-8-validate`) handled so the bundle works without them.
- `SKILL.md` command stays `node <skill folder>/scripts/qa.mjs qa/flows.json`.
- Test copies only the runtime plugin files to a clean temp directory with no `node_modules` and runs the fixture suite from there; also asserts the committed bundle is up to date with source and no Playwright/Puppeteer/Selenium is referenced.

## 5. Angular fixture

A small Angular app (router, forms, `HttpClient`) with a tiny local TypeScript mock API, planted with known bugs and mapped control flows:

| Planted bug | Expected result |
|---|---|
| Invalid email accepted / no validation error | related flow fails |
| Order total calculation wrong | related flow fails |
| Native dropdown dependent value wrong after async load | related flow fails |
| Async stale result shown after out-of-order responses | related flow fails |
| Uncaught runtime exception on a route | run fails with `exception` |
| 500 response shows no error state | related flow fails |
| Protected route still reachable after logout | related flow fails |
| Control flows for correct features (incl. wrong-password 401, favicon 404) | must pass — no false alarms |

Login fixture also supports cookie-only, sessionStorage-only and localStorage-only auth for the saved-session tests.

## 6. Evaluation — two separate result sets

Both use the same ground-truth manifest (planted bugs + correct control behaviors), kept outside the agent's workspace.

### A. Script evaluation (fixed, hand-authored flows)

- Run our flows against the Angular fixture 5 times with fresh browsers.
- Report:
  - **Bugs caught** — flow fails/`FLAKY` at the mapped assertion for the planted bug; harness errors and timeouts do not count.
  - **False alarms** — control flows that do not pass, or blocking issues not attributable to a planted bug.
  - **Agreement** — per-flow verdict, failure step and issue signature identical across all 5 runs.
- Acceptance asserts all planted bugs caught, zero false alarms, 100% agreement.

### B. Whole-skill evaluation (Antigravity agent writes the flows)

- Sandbox per trial contains only: the requirements document, app URL + required env var names, and a copy of the plugin. No flows, bug list, ground truth, grader, tests or fixture source. Facilitation answers only from the requirements.
- Run **3 independent fresh agent trials**; each agent follows `SKILL.md`, writes its own `qa/flows.json`, runs the script and replies with its report.
- Grader independently re-runs each generated flow file 5 times and verifies failures against ground truth — not the agent's claims. Reported separately:
  - **Bugs caught** per trial and union, using script-verified evidence.
  - **False alarms** — failed flows or claimed defects not supported by a planted bug (wrong expectation/selector), listed separately from harness/config errors.
  - **Agreement** — repeat-run agreement of each agent's flow file across 5 runs, cross-trial agreement (how many of the 3 agents caught each bug), and whether the agent's reply accurately relayed the script verdict.
- Results are presented in two separate tables — script evaluation and whole-skill evaluation are never merged.
- **Dependency:** no programmatic Antigravity agent interface is assumed. Build the sandbox, prompt, collector and grader; if an Antigravity CLI/API is available, run the 3 trials; otherwise the user runs the 3 sessions and the outputs are graded. Report actual measured numbers, not targets.

## 7. Order of work

1. TS scaffold + esbuild bundle pipeline + copy-folder smoke test; Angular fixture, mock API, requirements doc and ground-truth manifest; failing regression tests for the current bugs.
2. Pure modules: args/spec validation, URL policy, redaction, settle tracking, session snapshot encode/decode, report model + new verdict policy + `report.json`. Unit tests.
3. CDP client + browser lifecycle: crash/timeout handling, cleanup, signals. Integration tests.
4. Runner: native `select`, redirect/click allowlist guard, Angular settle waits, session save/restore, artifact/evidence handling. Integration tests.
5. Update `SKILL.md`/`plugin.json`, rebuild bundle, end-to-end run against fixture.
6. Script evaluation (5 repeats) and whole-skill evaluation (3 agent trials × 5 reruns) → separate metrics reports.
7. Final verification: typecheck, full suite, copy-folder run, dependency check, results and limitations summary.
