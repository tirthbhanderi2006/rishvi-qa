import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, BrowserLaunchError, type BrowserHandle } from './browser.js';
import { CdpClosedError, CdpError } from './cdp.js';
import { PolicyBlockedError, UrlPolicy, matchExpectedUrl, preflightReachable } from './policy.js';
import { Redactor } from './redact.js';
import {
  buildReport,
  classifyHttpIssue,
  type ArtifactRecord,
  type AttemptResult,
  type FlowResult,
  type IssueRecord,
  type QaReport,
  type StepTrace,
} from './report.js';
import {
  acquireSessionLock,
  buildStorageRestoreScript,
  filterSnapshotForPolicy,
  loadSessionSnapshot,
  saveSessionSnapshot,
  type CookieSnapshot,
  type OriginStorageSnapshot,
  type SessionSnapshot,
} from './session.js';
import { SettleTimeoutError, SettleTracker, waitForSettle } from './settle.js';
import type { CliOptions, FlowSpec, FlowStep, QaSpec, ViewportName } from './spec.js';

const VIEWPORTS: Record<ViewportName, [number, number]> = {
  desktop: [1440, 900],
  mobile: [390, 844],
};

const KEY_CODES: Record<string, { code: number; keyCode: number; text?: string; domCode: string }> = {
  Enter: { code: 13, keyCode: 13, text: '\r', domCode: 'Enter' },
  Tab: { code: 9, keyCode: 9, text: '\t', domCode: 'Tab' },
  Escape: { code: 27, keyCode: 27, domCode: 'Escape' },
  Backspace: { code: 8, keyCode: 8, domCode: 'Backspace' },
  ArrowDown: { code: 40, keyCode: 40, domCode: 'ArrowDown' },
  ArrowUp: { code: 38, keyCode: 38, domCode: 'ArrowUp' },
  Space: { code: 32, keyCode: 32, text: ' ', domCode: 'Space' },
};

class StepFailureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StepFailureError';
  }
}

class InvalidSelectorError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidSelectorError';
  }
}

function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'flow'
  );
}

function formatStepLabel(step: FlowStep): string {
  switch (step.kind) {
    case 'goto':
      return `goto ${step.target}`;
    case 'click':
      return `click ${step.selector}`;
    case 'fill':
      return `fill ${step.selector}`;
    case 'select':
      return `select ${step.selector} (${step.by})`;
    case 'check':
      return `check ${step.selector}`;
    case 'uncheck':
      return `uncheck ${step.selector}`;
    case 'hover':
      return `hover ${step.selector}`;
    case 'scroll':
      return step.selector ? `scroll ${step.selector}` : `scroll (${step.x ?? 0}, ${step.y ?? 0})`;
    case 'upload':
      return `upload ${step.selector}`;
    case 'goBack':
      return 'goBack';
    case 'reload':
      return 'reload';
    case 'press':
      return `press ${step.key}`;
    case 'expectText':
      return `expectText "${step.text}"`;
    case 'expectNotText':
      return `expectNotText "${step.text}"`;
    case 'expectUrl':
      return `expectUrl ${step.expected}`;
    case 'expectVisible':
      return `expectVisible ${step.selector}`;
    case 'expectHidden':
      return `expectHidden ${step.selector}`;
    case 'expectDisabled':
      return `expectDisabled ${step.selector}`;
    case 'expectValue':
      return `expectValue ${step.selector}`;
    case 'expectCount':
      return `expectCount ${step.selector} == ${step.count}`;
    case 'assertApi':
      return `assertApi ${step.method} ${step.url} == ${step.status}`;
  }
}

function resolveUploadPath(rawFilePath: string, opts: CliOptions, cwd: string): string {
  const allowedRoot = fs.existsSync(opts.uploadDir ?? path.join(cwd, 'qa'))
    ? fs.realpathSync(opts.uploadDir ?? path.join(cwd, 'qa'))
    : path.resolve(opts.uploadDir ?? path.join(cwd, 'qa'));
  const candidate = path.isAbsolute(rawFilePath) ? path.resolve(rawFilePath) : path.resolve(cwd, rawFilePath);
  if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
    throw new StepFailureError(`upload file not found: ${rawFilePath}`);
  }
  const realCandidate = fs.realpathSync(candidate);
  const rel = path.relative(allowedRoot, realCandidate);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new PolicyBlockedError(
      `upload file is outside allowed directory (${allowedRoot}); pass --upload-dir to allow another folder`,
    );
  }
  return realCandidate;
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export interface RunCallbacks {
  signal?: AbortSignal;
  cwd?: string;
}

export async function runSpec(spec: QaSpec, opts: CliOptions, callbacks: RunCallbacks = {}): Promise<QaReport> {
  const startedAt = Date.now();
  const cwd = callbacks.cwd ?? process.cwd();
  const redactor = new Redactor();

  // Register all $ENV:* secret values up front before anything can be logged or written
  for (const flow of spec.flows) {
    for (const step of flow.steps) {
      if ((step.kind === 'fill' || step.kind === 'expectValue') && step.envName) {
        redactor.registerSecret(process.env[step.envName]);
      }
    }
  }

  const policy = new UrlPolicy(opts.allowHosts);
  const flowResults: FlowResult[] = [];
  let browserProduct: string | undefined;

  // Validate baseUrl + preflight reachability with manual redirect checks (Bug #4)
  try {
    await preflightReachable(spec.baseUrl, policy);
  } catch (err) {
    const reason = redactor.redactText(err instanceof Error ? err.message : String(err));
    return buildReport({
      baseUrl: spec.baseUrl,
      flows: [],
      durationMs: Date.now() - startedAt,
      runLevel: { verdict: 'BLOCKED', reason },
      redactor,
    });
  }

  // Acquire locks for any sessions used by this run (deduplicated)
  const sessionNames = new Set<string>();
  if (opts.session) sessionNames.add(opts.session);
  if (spec.session) sessionNames.add(spec.session);
  for (const f of spec.flows) {
    if (f.session) sessionNames.add(f.session);
    if (f.saveSession) sessionNames.add(f.saveSession);
  }
  const releaseLocks: Array<() => void> = [];
  try {
    for (const sName of [...sessionNames].sort()) {
      releaseLocks.push(acquireSessionLock(sName, cwd));
    }
  } catch (err) {
    for (const rel of releaseLocks) rel();
    const reason = redactor.redactText(err instanceof Error ? err.message : String(err));
    return buildReport({
      baseUrl: spec.baseUrl,
      flows: [],
      durationMs: Date.now() - startedAt,
      runLevel: { verdict: 'BLOCKED', reason },
      redactor,
    });
  }

  let activeBrowser: BrowserHandle | undefined;
  const signal = callbacks.signal;

  const evalJs = async <T>(browser: BrowserHandle, fnSource: string, ...args: unknown[]): Promise<T> => {
    const res = await browser.cdp.send<{
      result?: { type?: string; value?: T; description?: string };
      exceptionDetails?: { text?: string; exception?: { description?: string } };
    }>('Runtime.evaluate', {
      expression: `(${fnSource})(...${JSON.stringify(args)})`,
      returnByValue: true,
      awaitPromise: false,
    });
    if (res.exceptionDetails) {
      const msg = res.exceptionDetails.exception?.description ?? res.exceptionDetails.text ?? 'evaluation error';
      if (/SyntaxError.*valid selector|Failed to execute 'querySelector'/i.test(msg)) {
        throw new InvalidSelectorError(msg);
      }
      throw new Error(msg);
    }
    return res.result?.value as T;
  };

  const waitUntil = async <T>(
    browser: BrowserHandle,
    label: string,
    check: () => Promise<T | null | false | undefined>,
    timeoutMs: number,
  ): Promise<T> => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (signal?.aborted) throw new PolicyBlockedError('run cancelled');
      if (browser.cdp.isClosed()) {
        throw new CdpClosedError(browser.getExitReason() ?? browser.cdp.getCloseReason() ?? 'browser disconnected');
      }
      // Do NOT swallow hard errors (Bug #7): InvalidSelectorError, CdpError, PolicyBlockedError propagate immediately!
      const val = await check();
      if (val) return val;
      await sleep(100);
    }
    throw new StepFailureError(`condition not met within ${timeoutMs}ms: ${label}`);
  };

  const runAttempt = async (
    flow: FlowSpec,
    flowId: string,
    vp: ViewportName,
    attemptNum: number,
  ): Promise<AttemptResult> => {
    const attemptStart = Date.now();
    const [width, height] = VIEWPORTS[vp];
    const steps: StepTrace[] = [];
    const issues: IssueRecord[] = [];
    const reqMeta = new Map<string, { url: string; method: string; type: string }>();
    const observedResponses: Array<{ requestId: string; method: string; url: string; status: number; type: string }> = [];
    const visitedOrigins = new Set<string>();
    const settleTracker = new SettleTracker();
    let blockedNavReason: string | undefined;
    let screenshotFile: string | undefined;
    let failureScreenshotFile: string | undefined;
    let failureTextExcerpt: string | undefined;
    let status: AttemptResult['status'] = 'PASS';
    let failedStep: string | undefined;
    let errorMsg: string | undefined;

    const addIssue = (issue: IssueRecord) => {
      issues.push({
        ...issue,
        detail: redactor.redactText(issue.detail).slice(0, 400),
        ...(issue.url ? { url: redactor.redactUrl(issue.url) } : {}),
      });
    };

    const loadSessionName = flow.session ?? opts.session ?? spec.session;
    let snapshotToRestore: SessionSnapshot | null = null;
    if (loadSessionName) {
      snapshotToRestore = loadSessionSnapshot(loadSessionName, policy, cwd);
    }

    let browser: BrowserHandle;
    try {
      browser = await launchBrowser({
        width,
        height,
        ...(opts.chromePath ? { chromePath: opts.chromePath } : {}),
        noSandbox: opts.noSandbox,
        ...(opts.headed ? { headed: true } : {}),
        commandTimeoutMs: opts.commandTimeoutMs,
        ...(signal ? { signal } : {}),
      });
    } catch (err) {
      return {
        attempt: attemptNum,
        status: signal?.aborted ? 'BLOCKED' : 'ERROR',
        error: redactor.redactText(err instanceof Error ? err.message : String(err)),
        durationMs: Date.now() - attemptStart,
        steps,
        issues,
      };
    }

    activeBrowser = browser;
    browserProduct = browser.product;

    const onAbort = () => {
      void browser.close();
    };
    signal?.addEventListener('abort', onAbort, { once: true });

    try {
      const { cdp } = browser;

      // Central top-level navigation guard via Fetch interception (Bug #5):
      // blocks redirects, link clicks, form posts, and JS navigations BEFORE Chrome hits the disallowed host.
      await cdp.send('Fetch.enable', {
        patterns: [{ resourceType: 'Document', requestStage: 'Request' }],
      });
      cdp.on('Fetch.requestPaused', (params) => {
        const requestId = String(params.requestId ?? '');
        const req = (params.request as { url?: string } | undefined) ?? {};
        const reqUrl = String(req.url ?? '');
        const decision = policy.checkUrl(reqUrl);
        if (!decision.allowed) {
          blockedNavReason = decision.reason ?? `navigation blocked: ${reqUrl}`;
          addIssue({
            type: 'policy',
            severity: 'blocking',
            detail: blockedNavReason,
            url: reqUrl,
          });
          void cdp.send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' }).catch(() => {});
          return;
        }
        try {
          visitedOrigins.add(new URL(reqUrl).origin);
        } catch {
          /* ignore */
        }
        void cdp.send('Fetch.continueRequest', { requestId }).catch(() => {});
      });

      // Block disallowed popups / new tabs immediately
      cdp.on('Target.targetCreated', (params) => {
        const info = (params.targetInfo as { targetId?: string; type?: string; url?: string } | undefined) ?? {};
        if (info.type !== 'page' || !info.targetId) return;
        const tUrl = info.url ?? '';
        if (tUrl && tUrl !== 'about:blank' && !policy.checkUrl(tUrl).allowed) {
          blockedNavReason = `popup navigation blocked: ${tUrl}`;
          addIssue({ type: 'policy', severity: 'blocking', detail: blockedNavReason, url: tUrl });
          void cdp.send('Target.closeTarget', { targetId: info.targetId }).catch(() => {});
        }
      });

      // Telemetry + Settle tracking
      cdp.on('Runtime.exceptionThrown', (params) => {
        const details = (params.exceptionDetails as { text?: string; exception?: { description?: string } } | undefined) ?? {};
        addIssue({
          type: 'exception',
          severity: 'blocking',
          detail: details.exception?.description ?? details.text ?? 'Uncaught runtime exception',
        });
      });

      cdp.on('Runtime.consoleAPICalled', (params) => {
        if (params.type !== 'error') return;
        const args = Array.isArray(params.args)
          ? (params.args as Array<{ subtype?: string; value?: unknown; description?: string }>)
          : [];
        const text = args.map((a) => (a.value !== undefined ? String(a.value) : (a.description ?? ''))).join(' ');
        // Angular's default ErrorHandler catches uncaught exceptions inside Zone.js and logs them via console.error("ERROR", err)
        const hasErrorObject = args.some((a) => a.subtype === 'error');
        const isAngularUnhandled =
          hasErrorObject && args[0]?.value === 'ERROR';
        if (isAngularUnhandled) {
          addIssue({
            type: 'exception',
            severity: 'blocking',
            detail: text || 'Unhandled Angular runtime exception',
          });
          return;
        }
        addIssue({
          type: 'console',
          severity: 'warning',
          detail: text || 'console.error called',
        });
      });

      cdp.on('Network.requestWillBeSent', (params) => {
        const requestId = String(params.requestId ?? '');
        const req = (params.request as { url?: string; method?: string } | undefined) ?? {};
        const url = String(req.url ?? '');
        const method = String(req.method ?? 'GET');
        const type = String(params.type ?? 'Other');
        reqMeta.set(requestId, { url, method, type });
        settleTracker.onRequestStart(requestId, url, method, type);
      });

      cdp.on('Network.responseReceived', (params) => {
        const requestId = String(params.requestId ?? '');
        const resp = (params.response as { url?: string; status?: number; mimeType?: string } | undefined) ?? {};
        const url = String(resp.url ?? '');
        const respStatus = Number(resp.status ?? 0);
        const type = String(params.type ?? reqMeta.get(requestId)?.type ?? 'Other');
        const method = reqMeta.get(requestId)?.method ?? 'GET';
        settleTracker.onResponseHeaders(requestId, resp.mimeType);

        if (type === 'XHR' || type === 'Fetch') {
          observedResponses.push({ requestId, method: method.toUpperCase(), url, status: respStatus, type });
          if (observedResponses.length > 500) observedResponses.shift();
        }

        if (respStatus >= 400) {
          const classified = classifyHttpIssue({
            method,
            url,
            status: respStatus,
            resourceType: type,
            expectedResponses: flow.expectedResponses,
            baseUrl: spec.baseUrl,
          });
          if (classified) addIssue(classified);
        }
      });

      cdp.on('Network.loadingFinished', (params) => {
        settleTracker.onRequestEnd(String(params.requestId ?? ''));
      });

      cdp.on('Network.loadingFailed', (params) => {
        const requestId = String(params.requestId ?? '');
        settleTracker.onRequestEnd(requestId);
        if (params.canceled) return;
        const meta = reqMeta.get(requestId);
        const errText = String(params.errorText ?? 'network failure');
        // BlockedByClient from our own Fetch policy guard is already recorded as a policy issue
        if (errText === 'net::ERR_BLOCKED_BY_CLIENT' && blockedNavReason) return;
        addIssue({
          type: 'network',
          severity: 'warning',
          detail: `${errText} ${meta?.url ?? ''}`.trim(),
          ...(meta?.url ? { url: meta.url } : {}),
        });
      });

      // Restore session cookies & web storage before first navigation
      if (snapshotToRestore) {
        if (snapshotToRestore.cookies.length > 0) {
          const cdpCookies = snapshotToRestore.cookies.map((c) => ({
            name: c.name,
            value: c.value,
            domain: c.domain,
            path: c.path,
            ...(c.secure !== undefined ? { secure: c.secure } : {}),
            ...(c.httpOnly !== undefined ? { httpOnly: c.httpOnly } : {}),
            ...(c.sameSite !== undefined ? { sameSite: c.sameSite } : {}),
            ...(c.expires !== undefined && c.expires !== -1 ? { expires: c.expires } : {}),
          }));
          await cdp.send('Storage.setCookies', { cookies: cdpCookies });
        }
        if (Object.keys(snapshotToRestore.origins).length > 0) {
          await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
            source: buildStorageRestoreScript(snapshotToRestore),
          });
        }
      }

      // Install lightweight DOM mutation timestamp observer for quiescence checks
      await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `(() => {
          window.__rishviLastDomMutation = Date.now();
          const start = () => {
            if (!document.documentElement) return;
            const obs = new MutationObserver(() => { window.__rishviLastDomMutation = Date.now(); });
            obs.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
          };
          if (document.documentElement) start();
          else document.addEventListener('DOMContentLoaded', start, { once: true });
        })();`,
      });

      const waitForAppSettle = async () => {
        await waitForSettle(settleTracker, {
          timeoutMs: opts.settleTimeoutMs,
          networkQuietMs: 220,
          domQuietMs: 140,
          redactor,
          ...(signal ? { signal } : {}),
          checkDomReadyAndQuiet: async (domQuietMs) => {
            if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
            const res = await evalJs<{ ready: boolean; stable: boolean; quiet: boolean }>(
              browser,
              `(quietMs) => {
                const ready = document.readyState === 'complete';
                let stable = true;
                try {
                  if (typeof window.getAllAngularTestabilities === 'function') {
                    const list = window.getAllAngularTestabilities();
                    if (Array.isArray(list) && list.length > 0) {
                      stable = list.every((t) => typeof t.isStable === 'function' ? t.isStable() : true);
                    }
                  }
                } catch (_e) { stable = true; }
                const last = Number(window.__rishviLastDomMutation || 0);
                const quiet = !last || (Date.now() - last >= quietMs);
                return { ready, stable, quiet };
              }`,
              domQuietMs,
            );
            return Boolean(res?.ready && res?.stable && res?.quiet);
          },
        });
      };

      const findUsableTarget = async (selector: string): Promise<{ x: number; y: number }> => {
        return waitUntil(
          browser,
          `usable element ${selector}`,
          () =>
            evalJs<{ x: number; y: number } | null>(
              browser,
              `(sel) => {
                const el = document.querySelector(sel);
                if (!el) return null;
                if (el.disabled || el.getAttribute('aria-disabled') === 'true') return null;
                if (typeof el.matches === 'function' && el.matches(':disabled')) return null;
                el.scrollIntoView({ block: 'center', inline: 'center' });
                const r = el.getBoundingClientRect();
                if (!r.width || !r.height) return null;
                const x = r.x + r.width / 2;
                const y = r.y + r.height / 2;
                const top = document.elementFromPoint(x, y);
                if (!top || (el !== top && !el.contains(top))) return null;
                return { x, y };
              }`,
              selector,
            ),
          opts.stepTimeoutMs,
        );
      };

      for (let si = 0; si < flow.steps.length; si++) {
        const step = flow.steps[si]!;
        const stepLabel = formatStepLabel(step);
        const stepStart = Date.now();
        failedStep = stepLabel;

        try {
          if (signal?.aborted) throw new PolicyBlockedError('run cancelled');
          if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);

          switch (step.kind) {
            case 'goto': {
              const targetUrl = await policy.resolveWithDns(step.target, spec.baseUrl);
              settleTracker.reset();
              const navRes = await cdp.send<{ errorText?: string }>('Page.navigate', { url: targetUrl });
              if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
              if (navRes.errorText) {
                if (navRes.errorText === 'net::ERR_BLOCKED_BY_CLIENT' && blockedNavReason) {
                  throw new PolicyBlockedError(blockedNavReason);
                }
                throw new StepFailureError(`navigation failed: ${navRes.errorText}`);
              }
              await waitForAppSettle();
              break;
            }
            case 'click': {
              const at = await findUsableTarget(step.selector);
              const mouse = { x: at.x, y: at.y, button: 'left', clickCount: 1 };
              await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...mouse });
              await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...mouse });
              await sleep(60);
              if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
              await waitForAppSettle();
              break;
            }
            case 'fill': {
              const value = step.envName ? process.env[step.envName] : step.value;
              if (value === undefined) {
                throw new StepFailureError(`missing environment variable: $ENV:${step.envName}`);
              }
              const at = await findUsableTarget(step.selector);
              const mouse = { x: at.x, y: at.y, button: 'left', clickCount: 1 };
              await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...mouse });
              await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...mouse });

              // Clear via native value setter + input event so Angular/React controls sync properly
              await evalJs(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  if (!el) throw new Error('element vanished before fill: ' + sel);
                  el.focus();
                  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
                  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
                  if (setter) setter.call(el, '');
                  else el.value = '';
                  el.dispatchEvent(new Event('input', { bubbles: true }));
                }`,
                step.selector,
              );
              if (value.length > 0) {
                await cdp.send('Input.insertText', { text: value });
              }
              await evalJs(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  if (!el) return;
                  el.dispatchEvent(new Event('change', { bubbles: true }));
                  el.blur();
                }`,
                step.selector,
              );
              const actual = await evalJs<string | null>(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  return el ? String(el.value ?? '') : null;
                }`,
                step.selector,
              );
              if (actual !== value) {
                const shownExpected = step.envName ? '[REDACTED]' : value;
                const shownActual = step.envName ? '[REDACTED]' : String(actual);
                throw new StepFailureError(
                  `fill value mismatch on ${step.selector}: expected "${shownExpected}", got "${shownActual}"`,
                );
              }
              await waitForAppSettle();
              break;
            }
            case 'select': {
              const selectResult = await evalJs<{ ok: boolean; reason?: string; actual?: string }>(
                browser,
                `(sel, by, target) => {
                  const nodes = document.querySelectorAll(sel);
                  if (nodes.length === 0) return { ok: false, reason: 'select element not found: ' + sel };
                  if (nodes.length > 1) return { ok: false, reason: 'ambiguous select selector (matched ' + nodes.length + '): ' + sel };
                  const el = nodes[0];
                  if (!(el instanceof HTMLSelectElement)) return { ok: false, reason: 'element is not a native <select>: ' + sel };
                  if (el.disabled || el.getAttribute('aria-disabled') === 'true' || el.matches(':disabled')) {
                    return { ok: false, reason: 'select element is disabled: ' + sel };
                  }
                  el.scrollIntoView({ block: 'center', inline: 'center' });
                  const r = el.getBoundingClientRect();
                  if (!r.width || !r.height) return { ok: false, reason: 'select element is hidden: ' + sel };
                  const options = Array.from(el.options);
                  const matches = options.filter((o) =>
                    by === 'value' ? o.value === target : o.textContent.trim() === target.trim(),
                  );
                  if (matches.length === 0) {
                    return { ok: false, reason: 'option not found by ' + by + ': ' + target };
                  }
                  if (matches.length > 1) {
                    return { ok: false, reason: 'ambiguous option by ' + by + ': ' + target };
                  }
                  const opt = matches[0];
                  if (opt.disabled) return { ok: false, reason: 'option is disabled: ' + target };
                  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
                  if (setter) setter.call(el, opt.value);
                  else el.value = opt.value;
                  opt.selected = true;
                  el.dispatchEvent(new Event('input', { bubbles: true }));
                  el.dispatchEvent(new Event('change', { bubbles: true }));
                  if (el.value !== opt.value) {
                    return { ok: false, reason: 'selection did not stick; actual value is ' + el.value };
                  }
                  return { ok: true, actual: el.value };
                }`,
                step.selector,
                step.by,
                step.value,
              );
              if (!selectResult.ok) {
                throw new StepFailureError(selectResult.reason ?? 'select failed');
              }
              await waitForAppSettle();
              break;
            }
            case 'press': {
              const info = KEY_CODES[step.key];
              if (!info) throw new StepFailureError(`unsupported key: ${step.key}`);
              await cdp.send('Input.dispatchKeyEvent', {
                type: 'keyDown',
                key: step.key,
                code: info.domCode,
                windowsVirtualKeyCode: info.keyCode,
                ...(info.text ? { text: info.text } : {}),
              });
              await cdp.send('Input.dispatchKeyEvent', {
                type: 'keyUp',
                key: step.key,
                code: info.domCode,
                windowsVirtualKeyCode: info.keyCode,
              });
              await sleep(60);
              if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
              await waitForAppSettle();
              break;
            }
            case 'check':
            case 'uncheck': {
              const wantChecked = step.kind === 'check';
              const at = await findUsableTarget(step.selector);
              const isChecked = await evalJs<boolean>(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  if (!el) return false;
                  if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) {
                    return el.checked;
                  }
                  const aria = el.getAttribute('aria-checked');
                  if (aria !== null) return aria === 'true';
                  throw new Error('element is not a checkbox, radio, or aria-checked control: ' + sel);
                }`,
                step.selector,
              );
              if (isChecked !== wantChecked) {
                const mouse = { x: at.x, y: at.y, button: 'left', clickCount: 1 };
                await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...mouse });
                await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...mouse });
                await sleep(60);
              }
              const actualChecked = await evalJs<boolean>(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  if (!el) return false;
                  if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) {
                    return el.checked;
                  }
                  return el.getAttribute('aria-checked') === 'true';
                }`,
                step.selector,
              );
              if (actualChecked !== wantChecked) {
                throw new StepFailureError(
                  `${step.kind} failed on ${step.selector}: expected checked=${wantChecked}, got ${actualChecked}`,
                );
              }
              await waitForAppSettle();
              break;
            }
            case 'hover': {
              const at = await findUsableTarget(step.selector);
              await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x, y: at.y });
              await sleep(100);
              await waitForAppSettle();
              break;
            }
            case 'scroll': {
              if (step.selector) {
                const found = await evalJs<boolean>(
                  browser,
                  `(sel) => {
                    const el = document.querySelector(sel);
                    if (!el) return false;
                    el.scrollIntoView({ block: 'center', inline: 'center' });
                    return true;
                  }`,
                  step.selector,
                );
                if (!found) throw new StepFailureError(`scroll target not found: ${step.selector}`);
              } else {
                await evalJs(
                  browser,
                  `(dx, dy) => { window.scrollBy(dx, dy); }`,
                  step.x ?? 0,
                  step.y ?? 0,
                );
              }
              await sleep(60);
              await waitForAppSettle();
              break;
            }
            case 'upload': {
              const resolvedFile = resolveUploadPath(step.filePath, opts, cwd);
              const doc = await cdp.send<{ root?: { nodeId?: number } }>('DOM.getDocument', { depth: 1 });
              const rootNodeId = doc.root?.nodeId;
              if (!rootNodeId) throw new StepFailureError('failed to read DOM document root for upload');
              const qRes = await cdp.send<{ nodeId?: number }>('DOM.querySelector', {
                nodeId: rootNodeId,
                selector: step.selector,
              });
              if (!qRes.nodeId) throw new StepFailureError(`file input not found: ${step.selector}`);
              const isFileInput = await evalJs<boolean>(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  return Boolean(el instanceof HTMLInputElement && el.type === 'file');
                }`,
                step.selector,
              );
              if (!isFileInput) throw new StepFailureError(`element is not <input type="file">: ${step.selector}`);
              await cdp.send('DOM.setFileInputFiles', { nodeId: qRes.nodeId, files: [resolvedFile] });
              const count = await evalJs<number>(
                browser,
                `(sel) => {
                  const el = document.querySelector(sel);
                  if (!el) return 0;
                  el.dispatchEvent(new Event('change', { bubbles: true }));
                  return el.files ? el.files.length : 0;
                }`,
                step.selector,
              );
              if (count < 1) throw new StepFailureError(`upload did not attach file to ${step.selector}`);
              await waitForAppSettle();
              break;
            }
            case 'goBack': {
              const hist = await cdp.send<{ currentIndex?: number; entries?: Array<{ id: number; url: string }> }>(
                'Page.getNavigationHistory',
              );
              const idx = hist.currentIndex ?? 0;
              const prev = hist.entries?.[idx - 1];
              if (!prev) throw new StepFailureError('cannot goBack: no previous history entry');
              const decision = policy.checkUrl(prev.url);
              if (!decision.allowed) throw new PolicyBlockedError(decision.reason ?? 'history URL blocked');
              await cdp.send('Page.navigateToHistoryEntry', { entryId: prev.id });
              await sleep(60);
              if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
              await waitForAppSettle();
              break;
            }
            case 'reload': {
              settleTracker.reset();
              await cdp.send('Page.reload', { ignoreCache: false });
              await sleep(60);
              if (blockedNavReason) throw new PolicyBlockedError(blockedNavReason);
              await waitForAppSettle();
              break;
            }
            case 'expectText': {
              await waitForAppSettle();
              await waitUntil(
                browser,
                `text "${step.text}"`,
                () =>
                  evalJs<boolean>(
                    browser,
                    `(t) => Boolean(document.body && document.body.innerText.includes(t))`,
                    step.text,
                  ),
                opts.stepTimeoutMs,
              );
              break;
            }
            case 'expectNotText': {
              await waitForAppSettle();
              await waitUntil(
                browser,
                `absence of text "${step.text}"`,
                () =>
                  evalJs<boolean>(
                    browser,
                    `(t) => Boolean(!document.body || !document.body.innerText.includes(t))`,
                    step.text,
                  ),
                opts.stepTimeoutMs,
              );
              break;
            }
            case 'expectUrl': {
              await waitForAppSettle();
              await waitUntil(
                browser,
                `url ${step.expected}`,
                async () => {
                  const href = await evalJs<string>(browser, `() => window.location.href`);
                  return matchExpectedUrl(href, step.expected);
                },
                opts.stepTimeoutMs,
              );
              break;
            }
            case 'expectVisible': {
              await waitForAppSettle();
              await findUsableTarget(step.selector);
              break;
            }
            case 'expectHidden': {
              await waitForAppSettle();
              await waitUntil(
                browser,
                `hidden ${step.selector}`,
                () =>
                  evalJs<boolean>(
                    browser,
                    `(sel) => {
                      const el = document.querySelector(sel);
                      if (!el) return true;
                      const style = window.getComputedStyle(el);
                      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) return true;
                      const r = el.getBoundingClientRect();
                      return r.width === 0 || r.height === 0;
                    }`,
                    step.selector,
                  ),
                opts.stepTimeoutMs,
              );
              break;
            }
            case 'expectDisabled': {
              await waitForAppSettle();
              await waitUntil(
                browser,
                `disabled ${step.selector}`,
                () =>
                  evalJs<boolean>(
                    browser,
                    `(sel) => {
                      const el = document.querySelector(sel);
                      if (!el) return false;
                      return Boolean(el.disabled || el.getAttribute('aria-disabled') === 'true' || (el.matches && el.matches(':disabled')));
                    }`,
                    step.selector,
                  ),
                opts.stepTimeoutMs,
              );
              break;
            }
            case 'expectValue': {
              const expected = step.envName ? process.env[step.envName] : step.value;
              if (expected === undefined) {
                throw new StepFailureError(`missing environment variable: $ENV:${step.envName}`);
              }
              await waitForAppSettle();
              await waitUntil(
                browser,
                `value on ${step.selector}`,
                async () => {
                  const actual = await evalJs<string | null>(
                    browser,
                    `(sel) => {
                      const el = document.querySelector(sel);
                      return el && 'value' in el ? String(el.value ?? '') : null;
                    }`,
                    step.selector,
                  );
                  return actual === expected;
                },
                opts.stepTimeoutMs,
              );
              break;
            }
            case 'expectCount': {
              await waitForAppSettle();
              await waitUntil(
                browser,
                `count ${step.count} for ${step.selector}`,
                async () => {
                  const n = await evalJs<number>(
                    browser,
                    `(sel) => document.querySelectorAll(sel).length`,
                    step.selector,
                  );
                  return n === step.count;
                },
                opts.stepTimeoutMs,
              );
              break;
            }
            case 'assertApi': {
              await waitForAppSettle();
              const targetPath = (() => {
                try {
                  return step.url.startsWith('/')
                    ? new URL(step.url, spec.baseUrl).pathname
                    : new URL(step.url).pathname;
                } catch {
                  return step.url;
                }
              })();
              const matches = observedResponses.filter((r) => {
                if (r.method !== step.method) return false;
                try {
                  return new URL(r.url).pathname === targetPath;
                } catch {
                  return false;
                }
              });
              if (matches.length === 0) {
                throw new StepFailureError(`no ${step.method} request observed matching ${targetPath}`);
              }
              const latest = matches[matches.length - 1]!;
              if (latest.status !== step.status) {
                throw new StepFailureError(
                  `API ${step.method} ${targetPath} returned HTTP ${latest.status}, expected ${step.status}`,
                );
              }
              if (step.bodyContains !== undefined) {
                const bodyRes = await cdp.send<{ body?: string; base64Encoded?: boolean }>(
                  'Network.getResponseBody',
                  { requestId: latest.requestId },
                );
                const bodyText = bodyRes.base64Encoded && bodyRes.body
                  ? Buffer.from(bodyRes.body, 'base64').toString('utf8')
                  : String(bodyRes.body ?? '');
                if (!bodyText.includes(step.bodyContains)) {
                  throw new StepFailureError(
                    `API ${step.method} ${targetPath} body did not contain "${step.bodyContains}"`,
                  );
                }
              }
              break;
            }
          }

          const durationMs = Date.now() - stepStart;
          steps.push({
            index: si,
            action: stepLabel,
            status: 'PASS',
            durationMs,
          });
          if (opts.verbose) {
            process.stdout.write(`  [${flow.name} · ${vp}] ${si + 1}/${flow.steps.length} ${redactor.redactText(stepLabel)} → PASS (${durationMs}ms)\n`);
          }
          if (opts.slowMoMs && opts.slowMoMs > 0) {
            await sleep(opts.slowMoMs);
          }
        } catch (err) {
          const msg = redactor.redactText(err instanceof Error ? err.message : String(err));
          if (err instanceof PolicyBlockedError || blockedNavReason) {
            status = 'BLOCKED';
            errorMsg = redactor.redactText(blockedNavReason ?? msg);
          } else if (err instanceof CdpClosedError || browser.didExitUnexpectedly()) {
            status = 'ERROR';
            errorMsg = redactor.redactText(browser.getExitReason() ?? msg);
          } else if (err instanceof BrowserLaunchError) {
            status = 'ERROR';
            errorMsg = msg;
          } else {
            status = 'FAIL';
            errorMsg = msg;
          }
          const durationMs = Date.now() - stepStart;
          steps.push({
            index: si,
            action: stepLabel,
            status,
            durationMs,
            error: errorMsg,
          });
          if (opts.verbose) {
            process.stdout.write(`  [${flow.name} · ${vp}] ${si + 1}/${flow.steps.length} ${redactor.redactText(stepLabel)} → ${status}: ${errorMsg}\n`);
          }
          // Capture exact screen state and text excerpt immediately at failure time
          if ((status === 'FAIL' || status === 'BLOCKED') && !browser.cdp.isClosed()) {
            try {
              const excerpt = await evalJs<string>(
                browser,
                `() => (document.body && document.body.innerText ? document.body.innerText.slice(0, 400) : '')`,
              );
              if (excerpt) failureTextExcerpt = redactor.redactText(excerpt);
            } catch {
              /* best effort */
            }
            try {
              const fShot = await cdp.send<{ data?: string }>(
                'Page.captureScreenshot',
                { format: 'png' },
                { timeoutMs: 5000 },
              );
              if (fShot.data) {
                fs.mkdirSync(opts.outDir, { recursive: true });
                failureScreenshotFile = `${flowId}-${vp}-attempt${attemptNum}-failure.png`;
                fs.writeFileSync(path.join(opts.outDir, failureScreenshotFile), fShot.data, 'base64');
              }
            } catch {
              /* best effort */
            }
          }
          break;
        }
      }

      if (status === 'PASS') {
        failedStep = undefined;
      }

      // Save session snapshot at the end of a passing saveSession flow
      if (status === 'PASS' && flow.saveSession && !browser.cdp.isClosed()) {
        const currentUrl = await evalJs<string>(browser, `() => window.location.href`).catch(() => '');
        if (currentUrl && policy.checkUrl(currentUrl).allowed) {
          try {
            visitedOrigins.add(new URL(currentUrl).origin);
          } catch {
            /* ignore */
          }
        }
        const cookieRes = await cdp.send<{ cookies?: CookieSnapshot[] }>('Storage.getCookies');
        const originsMap: Record<string, OriginStorageSnapshot> = {};

        for (const origin of visitedOrigins) {
          if (!policy.isOriginAllowed(origin)) continue;
          if (currentUrl.startsWith(origin)) {
            const storage = await evalJs<{
              localStorage: Record<string, string>;
              sessionStorage: Record<string, string>;
            }>(
              browser,
              `() => {
                const read = (s) => {
                  const out = {};
                  for (let i = 0; i < s.length; i++) {
                    const k = s.key(i);
                    if (k === null || k.startsWith('__rishvi_qa_restored__')) continue;
                    out[k] = s.getItem(k) ?? '';
                  }
                  return out;
                };
                return { localStorage: read(window.localStorage), sessionStorage: read(window.sessionStorage) };
              }`,
            );
            originsMap[origin] = storage;
          }
        }

        const filtered = filterSnapshotForPolicy(
          { cookies: cookieRes.cookies ?? [], origins: originsMap },
          policy,
        );
        saveSessionSnapshot(flow.saveSession, filtered, cwd);
      }

      // Best-effort UI heuristic warnings + screenshot (never crashes the entire run!)
      if (!browser.cdp.isClosed()) {
        try {
          const uiWarnings = await evalJs<string[]>(
            browser,
            `() => {
              const out = [];
              if (document.documentElement && document.documentElement.scrollWidth > window.innerWidth + 1) {
                out.push('horizontal overflow');
              }
              for (const e of document.querySelectorAll('input:not([type=hidden]),select,textarea')) {
                if (!e.labels?.length && !e.ariaLabel && !e.getAttribute('aria-labelledby')) {
                  out.push('unlabeled field ' + (e.name || e.id || e.type));
                }
              }
              for (const img of document.querySelectorAll('img:not([alt])')) {
                out.push('image without alt ' + (img.getAttribute('src') || ''));
              }
              return out;
            }`,
          );
          for (const w of uiWarnings ?? []) {
            addIssue({ type: 'ui', severity: 'warning', detail: w });
          }
        } catch {
          // Best-effort heuristic check
        }

        if (!failureScreenshotFile) {
          try {
            const shot = await cdp.send<{ data?: string }>('Page.captureScreenshot', { format: 'png' }, { timeoutMs: 8000 });
            if (shot.data) {
              fs.mkdirSync(opts.outDir, { recursive: true });
              screenshotFile = `${flowId}-${vp}-attempt${attemptNum}.png`;
              fs.writeFileSync(path.join(opts.outDir, screenshotFile), shot.data, 'base64');
            }
          } catch (err) {
            if (err instanceof CdpClosedError || err instanceof SettleTimeoutError) {
              // Preserve original flow outcome if browser died right at screenshot time
            }
          }
        }
      }
    } catch (err) {
      if (err instanceof PolicyBlockedError) {
        status = 'BLOCKED';
        errorMsg = redactor.redactText(err.message);
      } else if (err instanceof CdpError || browser.didExitUnexpectedly()) {
        status = 'ERROR';
        const fallback = err instanceof Error ? err.message : String(err);
        errorMsg = redactor.redactText(browser.getExitReason() ?? fallback);
      } else {
        status = 'ERROR';
        errorMsg = redactor.redactText(err instanceof Error ? err.message : String(err));
      }
    } finally {
      signal?.removeEventListener('abort', onAbort);
      await browser.close();
      activeBrowser = undefined;
    }

    const result: AttemptResult = {
      attempt: attemptNum,
      status,
      durationMs: Date.now() - attemptStart,
      steps,
      issues,
    };
    if (failedStep !== undefined) result.failedStep = failedStep;
    if (errorMsg !== undefined) result.error = errorMsg;
    if (screenshotFile !== undefined) result.screenshot = screenshotFile;
    if (failureScreenshotFile !== undefined) result.failureScreenshot = failureScreenshotFile;
    if (failureTextExcerpt !== undefined) result.failureTextExcerpt = failureTextExcerpt;
    return result;
  };

  try {
    for (let fi = 0; fi < spec.flows.length; fi++) {
      const flow = spec.flows[fi]!;
      const flowId = `f${String(fi + 1).padStart(2, '0')}-${slug(flow.name)}`;

      for (const vp of opts.viewports) {
        if (signal?.aborted) {
          return buildReport({
            baseUrl: spec.baseUrl,
            flows: flowResults,
            durationMs: Date.now() - startedAt,
            ...(browserProduct ? { browser: browserProduct } : {}),
            runLevel: { verdict: 'BLOCKED', reason: 'run cancelled by signal' },
            redactor,
          });
        }

        const attempts: AttemptResult[] = [];
        const first = await runAttempt(flow, flowId, vp, 1);
        attempts.push(first);

        let finalStatus = first.status;
        if (first.status === 'FAIL' && opts.retries > 0 && !signal?.aborted) {
          for (let r = 1; r <= opts.retries; r++) {
            const retryAttempt = await runAttempt(flow, flowId, vp, r + 1);
            attempts.push(retryAttempt);
            if (retryAttempt.status === 'PASS') {
              finalStatus = 'FLAKY';
              break;
            }
            finalStatus = retryAttempt.status;
            if (retryAttempt.status !== 'FAIL') break;
          }
        }

        // Preserve evidence from ALL attempts (Bug #8 & Bug #10), including failure-time screenshots!
        const artifacts: ArtifactRecord[] = [];
        for (const a of attempts) {
          if (a.failureScreenshot) {
            artifacts.push({
              id: `${flowId}-${vp}-attempt${a.attempt}-failure`,
              kind: 'failure-screenshot',
              flow: flow.name,
              viewport: vp,
              attempt: a.attempt,
              file: a.failureScreenshot,
            });
          }
          if (a.screenshot) {
            artifacts.push({
              id: `${flowId}-${vp}-attempt${a.attempt}`,
              kind: 'screenshot',
              flow: flow.name,
              viewport: vp,
              attempt: a.attempt,
              file: a.screenshot,
            });
          }
        }

        const allIssues = attempts.flatMap((a) => a.issues);
        const primaryFailure =
          attempts.find((a) => a.status !== 'PASS') ?? attempts[attempts.length - 1]!;

        const flowResult: FlowResult = {
          id: `${flowId}-${vp}`,
          name: flow.name,
          viewport: vp,
          critical: flow.critical,
          status: finalStatus,
          attempts,
          issues: allIssues,
          artifacts,
        };
        if (primaryFailure.failedStep !== undefined && finalStatus !== 'PASS') {
          flowResult.failedStep = primaryFailure.failedStep;
        }
        if (primaryFailure.error !== undefined && finalStatus !== 'PASS') {
          flowResult.error = primaryFailure.error;
        }
        if (primaryFailure.failureTextExcerpt !== undefined && finalStatus !== 'PASS') {
          flowResult.failureTextExcerpt = primaryFailure.failureTextExcerpt;
        }

        flowResults.push(flowResult);
      }
    }
  } finally {
    if (activeBrowser) {
      await activeBrowser.close();
    }
    for (const rel of releaseLocks) {
      rel();
    }
  }

  return buildReport({
    baseUrl: spec.baseUrl,
    flows: flowResults,
    durationMs: Date.now() - startedAt,
    ...(browserProduct ? { browser: browserProduct } : {}),
    redactor,
  });
}
