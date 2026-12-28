# Rishvi AI QA — Architecture

## Overview

Rishvi AI QA is a modular, zero-Playwright/Puppeteer/Selenium QA platform built in strict ESM TypeScript over **raw Chrome DevTools Protocol (CDP) WebSockets** (`ws`), bundled into a single self-contained executable (`rishvi-qa/skills/ui-qa/scripts/qa.mjs`).

```text
Input (URL + optional repo / requirements / flows.json / sessions)
  │
  ├─► Static Intelligence (src/intelligence.ts) ── Angular routes/forms/APIs + .NET endpoints + git diff
  ├─► Autonomous Explorer (src/autonomous.ts) ── Bounded CDP crawl, destructive-action guard, Knowledge Graph
  ├─► Risk-Based Planner (src/planner.ts) ────── Risk scoring + historical learning boost + flow generation
  │
  ├─► Execution Layer
  │     ├─ Functional Runner (src/runner.ts) ─── Raw CDP (src/cdp.ts), Browser lifecycle (src/browser.ts),
  │     │                                        Fetch navigation guard, Angular settle tracker (src/settle.ts),
  │     │                                        Saved sessions (src/session.ts), Headed/slow-mo transparency
  │     ├─ Specialized Engines (src/engines.ts) ─ a11y, responsive (10 viewports + breakpoint sweep),
  │     │                                         performance (LCP/CLS/INP/FCP/TTFB/long tasks), security,
  │     │                                         visual (redacted baselines + PNG pixel diff), network,
  │     │                                         data-integrity, localization
  │     └─ Browser Adapters (src/browser-adapters.ts) ─ Chromium CDP, Firefox BiDi (interface), Safari WD (interface)
  │
  ├─► Defect Intelligence (src/defects.ts) ───── SHA-256 fingerprinting, dedup, VERIFIED/UNCONFIRMED/INCONCLUSIVE/BLOCKED
  ├─► Continuous Learning (src/learning.ts) ──── Checksummed v2 history, rollback, audit trail (never weakens verdicts)
  └─► Deterministic Reporting ────────────────── report.json, report.md, offline report.html, defects.csv, exit code
```

## Non-Negotiable Guarantees
- **Raw CDP only:** No Playwright, Puppeteer, or Selenium anywhere in `package.json`, `src/`, or bundled `qa.mjs`.
- **Deterministic verdicts:** Computed solely by code (`src/report.ts`); AI agents and learning history cannot override blocking failures.
- **Safety by default:** Allowlisted top-level navigation interception (`Fetch.enable`), DNS/metadata-IP checks, `--upload-dir` sandboxing, destructive-action skipping in autonomous exploration, `$ENV:*` secret redaction, and opaque screenshot redaction overlays.
