import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { launchBrowser, type BrowserHandle } from './browser.js';
import { UrlPolicy } from './policy.js';
import { Redactor } from './redact.js';
import { restrictPermissions } from './session.js';
import { SettleTracker, waitForSettle } from './settle.js';

export type EngineName =
  | 'a11y'
  | 'responsive'
  | 'performance'
  | 'security'
  | 'visual'
  | 'network'
  | 'data-integrity'
  | 'localization';

export type EngineStatus = 'PASS' | 'WARN' | 'FAIL' | 'BLOCKED' | 'ERROR' | 'UNSUPPORTED';

export interface EngineFinding {
  id: string;
  engine: EngineName;
  severity: 'blocking' | 'warning' | 'info';
  rule: string;
  message: string;
  route: string;
  selector?: string;
  evidence?: string;
}

export interface ViewportCoverageCell {
  route: string;
  viewport: string;
  width: number;
  height: number;
  status: 'PASS' | 'FAIL' | 'BLOCKED' | 'SKIPPED' | 'NOT_TESTED';
  issues: string[];
  screenshot?: string;
}

export interface BreakpointTransition {
  fromWidth: number;
  toWidth: number;
  changes: string[];
}

export interface EngineResult {
  engine: EngineName;
  status: EngineStatus;
  route: string;
  durationMs: number;
  findings: EngineFinding[];
  metrics: Record<string, number | string | boolean>;
  limitations: string[];
  coverageMatrix?: ViewportCoverageCell[];
  breakpoints?: BreakpointTransition[];
}

export interface ViewportProfile {
  name: string;
  width: number;
  height: number;
  mobile: boolean;
}

export const DEFAULT_RESPONSIVE_PROFILES: ViewportProfile[] = [
  { name: 'desktop-1920', width: 1920, height: 1080, mobile: false },
  { name: 'desktop-1440', width: 1440, height: 900, mobile: false },
  { name: 'desktop-1366', width: 1366, height: 768, mobile: false },
  { name: 'laptop-1280', width: 1280, height: 800, mobile: false },
  { name: 'tablet-1024', width: 1024, height: 768, mobile: false },
  { name: 'tablet-768', width: 768, height: 1024, mobile: false },
  { name: 'mobile-430', width: 430, height: 932, mobile: true },
  { name: 'mobile-390', width: 390, height: 844, mobile: true },
  { name: 'mobile-375', width: 375, height: 812, mobile: true },
  { name: 'mobile-360', width: 360, height: 800, mobile: true },
];

export const ALL_SPECIALIST_ENGINES: EngineName[] = [
  'a11y',
  'responsive',
  'performance',
  'security',
  'visual',
  'network',
  'data-integrity',
  'localization',
];

export interface RunEnginesOptions {
  baseUrl: string;
  routes: string[];
  engines: EngineName[];
  allowHosts?: string[];
  outDir: string;
  baselinesDir?: string;
  approveBaselines?: boolean;
  visualDiffThresholdPct?: number;
  maskSelectors?: string[];
  redactScreenshotSelectors?: string[];
  customViewports?: ViewportProfile[];
  responsiveFullMatrix?: boolean;
  locale?: string;
  timezone?: string;
  perfBudget?: {
    maxLoadMs?: number;
    maxTtfbMs?: number;
    maxApiLatencyMs?: number;
    maxLcpMs?: number;
    maxCls?: number;
    blocking?: boolean;
  };
  securityBlocking?: boolean;
  chromePath?: string;
  noSandbox?: boolean;
  headed?: boolean;
  settleTimeoutMs?: number;
  redactor?: Redactor;
  cwd?: string;
}

// ---------------------------------------------------------------------------
// Minimal pure-Node PNG decoder (8-bit RGB/RGBA non-interlaced) for visual diff
// ---------------------------------------------------------------------------
interface DecodedPng {
  width: number;
  height: number;
  channels: 3 | 4;
  pixels: Buffer;
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function decodePng(buf: Buffer): DecodedPng | null {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buf.length < 33 || !buf.subarray(0, 8).equals(sig)) return null;

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatChunks: Buffer[] = [];

  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd + 4 > buf.length) return null;
    const data = buf.subarray(dataStart, dataEnd);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8] ?? 0;
      colorType = data[9] ?? 0;
      interlace = data[12] ?? 0;
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (bitDepth !== 8 || interlace !== 0 || (colorType !== 2 && colorType !== 6)) {
    return null;
  }
  const channels: 3 | 4 = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * channels;
  const pixels = Buffer.alloc(height * stride);

  let inOff = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[inOff++] ?? 0;
    const rowStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[inOff++] ?? 0;
      const a = x >= channels ? (pixels[rowStart + x - channels] ?? 0) : 0;
      const b = y > 0 ? (pixels[rowStart - stride + x] ?? 0) : 0;
      const c = y > 0 && x >= channels ? (pixels[rowStart - stride + x - channels] ?? 0) : 0;
      let decoded = val;
      if (filter === 1) decoded = (val + a) & 0xff;
      else if (filter === 2) decoded = (val + b) & 0xff;
      else if (filter === 3) decoded = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) decoded = (val + paeth(a, b, c)) & 0xff;
      pixels[rowStart + x] = decoded;
    }
  }
  return { width, height, channels, pixels };
}

export function comparePngBuffers(
  baselineBuf: Buffer,
  currentBuf: Buffer,
  tolerance = 12,
): { supported: boolean; sizeChanged: boolean; diffPercent: number; changedPixels: number; totalPixels: number } {
  if (baselineBuf.equals(currentBuf)) {
    return { supported: true, sizeChanged: false, diffPercent: 0, changedPixels: 0, totalPixels: 1 };
  }
  const a = decodePng(baselineBuf);
  const b = decodePng(currentBuf);
  if (!a || !b) {
    return { supported: false, sizeChanged: false, diffPercent: 100, changedPixels: 0, totalPixels: 0 };
  }
  if (a.width !== b.width || a.height !== b.height || a.channels !== b.channels) {
    return { supported: true, sizeChanged: true, diffPercent: 100, changedPixels: b.width * b.height, totalPixels: b.width * b.height };
  }
  const totalPixels = a.width * a.height;
  let changed = 0;
  for (let i = 0; i < a.pixels.length; i += a.channels) {
    const dr = Math.abs((a.pixels[i] ?? 0) - (b.pixels[i] ?? 0));
    const dg = Math.abs((a.pixels[i + 1] ?? 0) - (b.pixels[i + 1] ?? 0));
    const db = Math.abs((a.pixels[i + 2] ?? 0) - (b.pixels[i + 2] ?? 0));
    if (dr > tolerance || dg > tolerance || db > tolerance) changed++;
  }
  const diffPercent = totalPixels > 0 ? Number(((changed / totalPixels) * 100).toFixed(3)) : 0;
  return { supported: true, sizeChanged: false, diffPercent, changedPixels: changed, totalPixels };
}

function slug(v: string): string {
  return v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'root';
}

function findingId(engine: EngineName, rule: string, route: string, detail: string): string {
  return crypto.createHash('sha256').update(`${engine}|${rule}|${route}|${detail}`).digest('hex').slice(0, 12);
}

async function evalInPage<T>(browser: BrowserHandle, fnSource: string, ...args: unknown[]): Promise<T> {
  const res = await browser.cdp.send<{
    result?: { value?: T };
    exceptionDetails?: { text?: string; exception?: { description?: string } };
  }>('Runtime.evaluate', {
    expression: `(${fnSource})(...${JSON.stringify(args)})`,
    returnByValue: true,
    awaitPromise: true,
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text ?? 'eval failed');
  }
  return res.result?.value as T;
}

/**
 * Injects opaque redaction overlays over sensitive regions (password/email/token inputs
 * and caller-configured selectors) before capturing screenshots.
 */
async function applyScreenshotRedaction(browser: BrowserHandle, extraSelectors: string[] = []): Promise<void> {
  const selectors = [
    'input[type="password"]',
    'input[type="email"]',
    'input[name*="token" i]',
    'input[name*="secret" i]',
    '[data-sensitive]',
    ...extraSelectors,
  ];
  await evalInPage(
    browser,
    `(sels) => {
      const containerId = '__rishvi_redact_overlays__';
      document.getElementById(containerId)?.remove();
      const wrap = document.createElement('div');
      wrap.id = containerId;
      wrap.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;';
      for (const sel of sels) {
        try {
          for (const el of document.querySelectorAll(sel)) {
            const r = el.getBoundingClientRect();
            if (!r.width || !r.height) continue;
            const box = document.createElement('div');
            box.style.cssText = 'position:fixed;background:#111;color:#fff;font:10px monospace;display:flex;align-items:center;justify-content:center;' +
              'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;';
            box.textContent = '[REDACTED]';
            wrap.appendChild(box);
          }
        } catch (_e) {}
      }
      document.body.appendChild(wrap);
    }`,
    selectors,
  );
}

async function clearScreenshotRedaction(browser: BrowserHandle): Promise<void> {
  await evalInPage(browser, `() => { document.getElementById('__rishvi_redact_overlays__')?.remove(); }`).catch(() => {});
}

async function stabilizeVisualPage(browser: BrowserHandle, maskSelectors: string[] = []): Promise<void> {
  await evalInPage(
    browser,
    `async (masks) => {
      const styleId = '__rishvi_visual_freeze__';
      if (!document.getElementById(styleId)) {
        const st = document.createElement('style');
        st.id = styleId;
        st.textContent = '*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; caret-color: transparent !important; }';
        document.head?.appendChild(st);
      }
      for (const sel of masks) {
        try {
          for (const el of document.querySelectorAll(sel)) {
            el.style.visibility = 'hidden';
          }
        } catch (_e) {}
      }
      if (document.fonts && document.fonts.ready) {
        await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1000))]);
      }
    }`,
    maskSelectors,
  );
}

export async function runSpecializedEngines(opts: RunEnginesOptions): Promise<EngineResult[]> {
  const cwd = opts.cwd ?? process.cwd();
  const policy = new UrlPolicy(opts.allowHosts ?? []);
  const redactor = opts.redactor ?? new Redactor();
  const baselinesDir = opts.baselinesDir ?? path.join(cwd, '.rishvi-qa', 'baselines');
  const threshold = opts.visualDiffThresholdPct ?? 0.5;
  const results: EngineResult[] = [];
  const viewports = opts.customViewports?.length ? opts.customViewports : DEFAULT_RESPONSIVE_PROFILES;

  for (const route of opts.routes) {
    const startedUrl = await policy.resolveWithDns(route, opts.baseUrl);
    const baseOrigin = new URL(opts.baseUrl).origin;
    const isHttps = startedUrl.startsWith('https://');
    let browser: BrowserHandle | undefined;

    try {
      browser = await launchBrowser({
        width: 1440,
        height: 900,
        ...(opts.chromePath ? { chromePath: opts.chromePath } : {}),
        noSandbox: Boolean(opts.noSandbox),
        ...(opts.headed ? { headed: true } : {}),
        commandTimeoutMs: 15000,
      });
      const { cdp } = browser;
      const settleTracker = new SettleTracker();
      const docHeaders = new Map<string, Record<string, string>>();
      const apiCorsIssues: string[] = [];
      const mixedContentUrls: string[] = [];
      const failedResources: string[] = [];
      const requestTimes = new Map<string, { url: string; start: number; type: string }>();
      const apiLatencies: Array<{ url: string; durationMs: number; status: number }> = [];
      const crossOriginCalls: string[] = [];

      // Inject PerformanceObserver before app boots to capture LCP, CLS, INP, and Long Tasks
      await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `(() => {
          window.__rishviPerf = { lcp: 0, cls: 0, inp: 0, longTasks: 0 };
          try {
            new PerformanceObserver((l) => {
              const e = l.getEntries().pop();
              if (e) window.__rishviPerf.lcp = Math.round(e.startTime);
            }).observe({ type: 'largest-contentful-paint', buffered: true });
          } catch (_e) {}
          try {
            new PerformanceObserver((l) => {
              for (const e of l.getEntries()) {
                if (!e.hadRecentInput) window.__rishviPerf.cls += e.value || 0;
              }
            }).observe({ type: 'layout-shift', buffered: true });
          } catch (_e) {}
          try {
            new PerformanceObserver((l) => {
              window.__rishviPerf.longTasks += l.getEntries().length;
            }).observe({ type: 'longtask', buffered: true });
          } catch (_e) {}
          try {
            new PerformanceObserver((l) => {
              for (const e of l.getEntries()) {
                if (e.duration > window.__rishviPerf.inp) window.__rishviPerf.inp = Math.round(e.duration);
              }
            }).observe({ type: 'event', buffered: true, durationThreshold: 16 });
          } catch (_e) {}
        })();`,
      });

      if (opts.locale) {
        await cdp.send('Emulation.setLocaleOverride', { locale: opts.locale }).catch(() => {});
      }
      if (opts.timezone) {
        await cdp.send('Emulation.setTimezoneOverride', { timezoneId: opts.timezone }).catch(() => {});
      }

      await cdp.send('Fetch.enable', {
        patterns: [{ resourceType: 'Document', requestStage: 'Request' }],
      });
      cdp.on('Fetch.requestPaused', (p) => {
        const requestId = String(p.requestId ?? '');
        const reqUrl = String((p.request as { url?: string } | undefined)?.url ?? '');
        if (!policy.checkUrl(reqUrl).allowed) {
          void cdp.send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' }).catch(() => {});
          return;
        }
        void cdp.send('Fetch.continueRequest', { requestId }).catch(() => {});
      });

      cdp.on('Network.requestWillBeSent', (p) => {
        const id = String(p.requestId ?? '');
        const reqUrl = String((p.request as { url?: string } | undefined)?.url ?? '');
        const method = String((p.request as { method?: string } | undefined)?.method ?? 'GET');
        const type = String(p.type ?? 'Other');
        settleTracker.onRequestStart(id, reqUrl, method, type);
        requestTimes.set(id, { url: reqUrl, start: Date.now(), type });
        if (isHttps && reqUrl.startsWith('http://')) {
          mixedContentUrls.push(redactor.redactUrl(reqUrl));
        }
        if ((type === 'XHR' || type === 'Fetch') && reqUrl.startsWith('http')) {
          try {
            if (new URL(reqUrl).origin !== baseOrigin) crossOriginCalls.push(redactor.redactUrl(reqUrl));
          } catch { /* ignore */ }
        }
      });

      cdp.on('Network.responseReceived', (p) => {
        const id = String(p.requestId ?? '');
        const resp = (p.response as { url?: string; status?: number; headers?: Record<string, string>; mimeType?: string } | undefined) ?? {};
        settleTracker.onResponseHeaders(id, resp.mimeType);
        const status = Number(resp.status ?? 0);
        const url = String(resp.url ?? '');
        if (status >= 400 && (p.type === 'XHR' || p.type === 'Fetch')) {
          failedResources.push(`${status} ${redactor.redactUrl(url)}`);
        }
        if (resp.headers) {
          const norm: Record<string, string> = {};
          for (const [k, v] of Object.entries(resp.headers)) norm[k.toLowerCase()] = String(v);
          if (p.type === 'Document') docHeaders.set(url, norm);
          if (p.type === 'XHR' || p.type === 'Fetch') {
            if (norm['access-control-allow-origin'] === '*' && norm['access-control-allow-credentials'] === 'true') {
              apiCorsIssues.push(`Wildcard CORS with credentials on ${redactor.redactUrl(url)}`);
            }
          }
        }
        const meta = requestTimes.get(id);
        if (meta && (meta.type === 'XHR' || meta.type === 'Fetch')) {
          apiLatencies.push({ url: redactor.redactUrl(meta.url), durationMs: Date.now() - meta.start, status });
        }
      });

      cdp.on('Network.loadingFinished', (p) => settleTracker.onRequestEnd(String(p.requestId ?? '')));
      cdp.on('Network.loadingFailed', (p) => settleTracker.onRequestEnd(String(p.requestId ?? '')));

      await cdp.send('Page.navigate', { url: startedUrl });
      await waitForSettle(settleTracker, {
        timeoutMs: opts.settleTimeoutMs ?? 10000,
        networkQuietMs: 220,
        domQuietMs: 120,
        redactor,
        checkDomReadyAndQuiet: async () => evalInPage<boolean>(browser!, `() => document.readyState === 'complete'`),
      });

      for (const engine of opts.engines) {
        const t0 = Date.now();
        const findings: EngineFinding[] = [];
        let metrics: Record<string, number | string | boolean> = {};
        let limitations: string[] = [];
        let status: EngineStatus = 'PASS';
        let coverageMatrix: ViewportCoverageCell[] | undefined;
        let breakpoints: BreakpointTransition[] | undefined;

        if (engine === 'a11y') {
          const audit = await evalInPage<{
            findings: Array<{ rule: string; severity: 'blocking' | 'warning'; message: string; selector?: string }>;
            checkedContrastCount: number;
            elementCount: number;
          }>(
            browser,
            `() => {
              const findings = [];
              if (!document.documentElement.getAttribute('lang')) {
                findings.push({ rule: 'html-has-lang', severity: 'blocking', message: '<html> element is missing a lang attribute', selector: 'html' });
              }
              if (!document.querySelector('main, [role=main]')) {
                findings.push({ rule: 'landmark-main', severity: 'warning', message: 'Page has no <main> landmark', selector: 'body' });
              }
              const headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => Number(h.tagName[1]));
              for (let i = 1; i < headings.length; i++) {
                if (headings[i] - headings[i - 1] > 1) {
                  findings.push({ rule: 'heading-order', severity: 'warning', message: 'Heading level skipped from h' + headings[i - 1] + ' to h' + headings[i] });
                }
              }
              const idCounts = new Map();
              for (const el of document.querySelectorAll('[id]')) idCounts.set(el.id, (idCounts.get(el.id) || 0) + 1);
              for (const [id, cnt] of idCounts) {
                if (cnt > 1) findings.push({ rule: 'duplicate-id', severity: 'blocking', message: 'Duplicate id "' + id + '" (' + cnt + ' elements)', selector: '#' + id });
              }
              for (const el of document.querySelectorAll('[tabindex]')) {
                const tv = Number(el.getAttribute('tabindex'));
                if (tv > 0) findings.push({ rule: 'tabindex-positive', severity: 'warning', message: 'Avoid positive tabindex="' + tv + '"' });
              }
              for (const el of document.querySelectorAll('[aria-expanded]')) {
                const v = el.getAttribute('aria-expanded');
                if (v !== 'true' && v !== 'false') findings.push({ rule: 'aria-valid-state', severity: 'blocking', message: 'Invalid aria-expanded="' + v + '"' });
              }
              for (const el of document.querySelectorAll('[aria-hidden]')) {
                const v = el.getAttribute('aria-hidden');
                if (v !== 'true' && v !== 'false') findings.push({ rule: 'aria-valid-state', severity: 'blocking', message: 'Invalid aria-hidden="' + v + '"' });
              }
              for (const btn of document.querySelectorAll('button, a[href]')) {
                const name = (btn.innerText || btn.getAttribute('aria-label') || btn.getAttribute('title') || '').trim();
                if (!name) findings.push({ rule: 'accessible-name', severity: 'blocking', message: btn.tagName.toLowerCase() + ' has no accessible name' });
              }
              for (const inp of document.querySelectorAll('input:not([type=hidden]),select,textarea')) {
                if (!inp.labels?.length && !inp.getAttribute('aria-label') && !inp.getAttribute('aria-labelledby')) {
                  findings.push({ rule: 'form-label', severity: 'blocking', message: 'Form control missing label: ' + (inp.name || inp.id || inp.type) });
                }
              }
              for (const img of document.querySelectorAll('img:not([alt])')) {
                findings.push({ rule: 'image-alt', severity: 'blocking', message: 'Image missing alt attribute: ' + (img.getAttribute('src') || '') });
              }
              const dialogs = document.querySelectorAll('[role=dialog], dialog[open]');
              for (const d of dialogs) {
                if (!d.getAttribute('aria-label') && !d.getAttribute('aria-labelledby')) {
                  findings.push({ rule: 'dialog-accessible-name', severity: 'warning', message: 'Open dialog missing aria-label or aria-labelledby' });
                }
              }
              const hasForms = document.querySelectorAll('form').length > 0;
              if (hasForms && !document.querySelector('[role=alert], [aria-live]')) {
                findings.push({ rule: 'error-announcement', severity: 'warning', message: 'Form has no role="alert" or aria-live region for error announcements' });
              }
              // Double-escaped regex inside template string!
              const parseRgb = (s) => {
                const m = /rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/.exec(s || '');
                if (!m) return null;
                return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
              };
              const lum = ({ r, g, b }) => {
                const toLin = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
                return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
              };
              const getBg = (el) => {
                let cur = el;
                while (cur) {
                  const rgb = parseRgb(window.getComputedStyle(cur).backgroundColor);
                  if (rgb && rgb.a > 0.85) return rgb;
                  cur = cur.parentElement;
                }
                return { r: 255, g: 255, b: 255, a: 1 };
              };
              let checkedContrastCount = 0;
              for (const el of [...document.querySelectorAll('h1,h2,h3,p,a,button,label')].slice(0, 50)) {
                if (!(el.innerText || '').trim()) continue;
                const r = el.getBoundingClientRect();
                if (!r.width || !r.height) continue;
                const cs = window.getComputedStyle(el);
                const fg = parseRgb(cs.color);
                if (!fg) continue;
                const bg = getBg(el);
                const ratio = (Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05);
                checkedContrastCount++;
                const fontSize = parseFloat(cs.fontSize || '16');
                const minRatio = fontSize >= 24 ? 3.0 : 4.5;
                if (ratio < minRatio) {
                  findings.push({ rule: 'color-contrast', severity: 'warning', message: 'Low contrast ratio ' + ratio.toFixed(2) + ':1 (< ' + minRatio + ':1) on "' + el.innerText.trim().slice(0, 40) + '"' });
                }
              }
              return { findings, checkedContrastCount, elementCount: document.querySelectorAll('*').length };
            }`,
          );
          for (const f of audit.findings) {
            findings.push({
              id: findingId(engine, f.rule, route, f.message),
              engine,
              severity: f.severity,
              rule: f.rule,
              message: f.message,
              route,
              ...(f.selector ? { selector: f.selector } : {}),
            });
          }
          metrics = { checkedContrastCount: audit.checkedContrastCount, elementCount: audit.elementCount, findingCount: findings.length };
          limitations = [
            'Automated checks do not replace manual WCAG 2.2 AA review, screen-reader announcements testing, or full keyboard focus-trap verification.',
          ];
          status = findings.some((f) => f.severity === 'blocking') ? 'FAIL' : findings.length > 0 ? 'WARN' : 'PASS';
        } else if (engine === 'responsive') {
          coverageMatrix = [];
          breakpoints = [];
          let overflowCount = 0;
          let overlapCount = 0;
          let clippedCount = 0;
          let smallTouchCount = 0;

          const activeProfiles = opts.responsiveFullMatrix
            ? viewports
            : [viewports[0]!, viewports[1]!, viewports[5]!, viewports[7]!].filter(Boolean);

          for (const vp of activeProfiles) {
            await cdp.send('Emulation.setDeviceMetricsOverride', {
              width: vp.width, height: vp.height, deviceScaleFactor: 1, mobile: vp.mobile,
            });
            const check = await evalInPage<{
              overflow: boolean; scrollWidth: number; innerWidth: number;
              outOfBounds: string[]; overlaps: string[]; clipped: string[];
              brokenMedia: string[]; smallTargets: string[]; navVisible: number;
            }>(
              browser,
              `(isMobile) => {
                const iw = window.innerWidth;
                const sw = document.documentElement.scrollWidth;
                const overflow = sw > iw + 1;
                const outOfBounds = [];
                const clipped = [];
                const overlaps = [];
                const smallTargets = [];
                const brokenMedia = [];
                const interactive = [...document.querySelectorAll('button, a[href], input:not([type=hidden]), select')].filter((el) => {
                  const r = el.getBoundingClientRect();
                  return r.width > 0 && r.height > 0 && window.getComputedStyle(el).visibility !== 'hidden';
                });
                const rects = interactive.map((el) => ({ el, r: el.getBoundingClientRect() }));
                for (const { el, r } of rects) {
                  const label = (el.innerText || el.getAttribute('aria-label') || el.id || el.tagName).trim().slice(0, 28);
                  if (r.right > iw + 2) outOfBounds.push(label + ' (right=' + Math.round(r.right) + '>' + iw + ')');
                  if (el.scrollWidth > el.clientWidth + 4 && window.getComputedStyle(el).overflowX === 'hidden') {
                    clipped.push(label);
                  }
                  if (isMobile && (r.width < 28 || r.height < 28)) {
                    smallTargets.push(label + ' (' + Math.round(r.width) + 'x' + Math.round(r.height) + ')');
                  }
                }
                // Pairwise overlap check on interactive controls (bounded to first 40)
                const limited = rects.slice(0, 40);
                for (let i = 0; i < limited.length; i++) {
                  for (let j = i + 1; j < limited.length; j++) {
                    const a = limited[i].r, b = limited[j].r;
                    const ix = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
                    const iy = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
                    if (ix > 4 && iy > 4) {
                      const la = (limited[i].el.innerText || limited[i].el.tagName).trim().slice(0, 18);
                      const lb = (limited[j].el.innerText || limited[j].el.tagName).trim().slice(0, 18);
                      overlaps.push(la + ' overlaps ' + lb);
                    }
                  }
                }
                for (const img of document.querySelectorAll('img')) {
                  if (img.offsetParent !== null && img.naturalWidth === 0) {
                    brokenMedia.push(img.getAttribute('src') || 'img');
                  }
                }
                const navVisible = [...document.querySelectorAll('nav a, nav button')].filter((n) => n.getBoundingClientRect().width > 0).length;
                return {
                  overflow, scrollWidth: sw, innerWidth: iw,
                  outOfBounds: outOfBounds.slice(0, 8),
                  overlaps: overlaps.slice(0, 8),
                  clipped: clipped.slice(0, 8),
                  brokenMedia: brokenMedia.slice(0, 8),
                  smallTargets: smallTargets.slice(0, 8),
                  navVisible,
                };
              }`,
              vp.mobile,
            );

            const cellIssues: string[] = [];
            if (check.overflow) {
              overflowCount++;
              const msg = `Horizontal overflow at ${vp.name} (${check.scrollWidth}px > ${check.innerWidth}px)`;
              cellIssues.push(msg);
              findings.push({ id: findingId(engine, 'horizontal-overflow', route, vp.name), engine, severity: 'blocking', rule: 'horizontal-overflow', message: msg, route });
            }
            for (const oob of check.outOfBounds) {
              cellIssues.push(`Outside viewport: ${oob}`);
              findings.push({ id: findingId(engine, 'outside-viewport', route, `${vp.name}:${oob}`), engine, severity: 'warning', rule: 'outside-viewport', message: `${vp.name}: ${oob}`, route });
            }
            for (const ov of check.overlaps) {
              overlapCount++;
              cellIssues.push(`Overlap: ${ov}`);
              findings.push({ id: findingId(engine, 'overlapping-controls', route, `${vp.name}:${ov}`), engine, severity: 'blocking', rule: 'overlapping-controls', message: `${vp.name}: ${ov}`, route });
            }
            for (const cl of check.clipped) {
              clippedCount++;
              cellIssues.push(`Clipped: ${cl}`);
              findings.push({ id: findingId(engine, 'clipped-control', route, `${vp.name}:${cl}`), engine, severity: 'warning', rule: 'clipped-control', message: `${vp.name}: ${cl}`, route });
            }
            for (const st of check.smallTargets) {
              smallTouchCount++;
              cellIssues.push(`Touch target: ${st}`);
              findings.push({ id: findingId(engine, 'touch-target-size', route, `${vp.name}:${st}`), engine, severity: 'warning', rule: 'touch-target-size', message: `Small touch target at ${vp.name}: ${st}`, route });
            }
            for (const bm of check.brokenMedia) {
              cellIssues.push(`Broken media: ${bm}`);
              findings.push({ id: findingId(engine, 'broken-media', route, `${vp.name}:${bm}`), engine, severity: 'warning', rule: 'broken-media', message: `Broken visible image at ${vp.name}: ${bm}`, route });
            }

            const hasBlocking = check.overflow || check.overlaps.length > 0;
            coverageMatrix.push({
              route,
              viewport: vp.name,
              width: vp.width,
              height: vp.height,
              status: hasBlocking ? 'FAIL' : 'PASS',
              issues: cellIssues,
            });
          }

          // Mark unexecuted profiles explicitly as NOT_TESTED (honest coverage matrix!)
          const testedNames = new Set(activeProfiles.map((p) => p.name));
          for (const vp of viewports) {
            if (!testedNames.has(vp.name)) {
              coverageMatrix.push({ route, viewport: vp.name, width: vp.width, height: vp.height, status: 'NOT_TESTED', issues: [] });
            }
          }

          // Continuous breakpoint discovery sweep (1440 → 360)
          const sweepWidths = [1440, 1280, 1024, 900, 768, 640, 480, 390, 360];
          let prevState: { overflow: boolean; navVisible: number; width: number } | undefined;
          for (const w of sweepWidths) {
            await cdp.send('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 1, mobile: w <= 480 });
            const st = await evalInPage<{ overflow: boolean; navVisible: number }>(
              browser,
              `() => ({
                overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
                navVisible: [...document.querySelectorAll('nav a, nav button')].filter((n) => n.getBoundingClientRect().width > 0).length,
              })`,
            );
            if (prevState) {
              const changes: string[] = [];
              if (!prevState.overflow && st.overflow) changes.push('horizontal overflow begins');
              if (prevState.overflow && !st.overflow) changes.push('horizontal overflow resolves');
              if (prevState.navVisible !== st.navVisible) changes.push(`nav items changed (${prevState.navVisible} → ${st.navVisible})`);
              if (changes.length > 0) breakpoints.push({ fromWidth: prevState.width, toWidth: w, changes });
            }
            prevState = { ...st, width: w };
          }

          await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
          metrics = {
            profilesTested: activeProfiles.length,
            profilesTotal: viewports.length,
            overflowCount,
            overlapCount,
            clippedCount,
            smallTouchCount,
            breakpointTransitions: breakpoints.length,
          };
          limitations = [
            'Device emulation is distinct from real mobile/tablet hardware testing.',
            ...(activeProfiles.length < viewports.length
              ? [`${viewports.length - activeProfiles.length} viewport profiles marked NOT_TESTED (enable full matrix for all ${viewports.length}).`]
              : []),
          ];
          status = overflowCount > 0 || overlapCount > 0 ? 'FAIL' : (clippedCount > 0 || smallTouchCount > 0) ? 'WARN' : 'PASS';
        } else if (engine === 'performance') {
          const perf = await evalInPage<{
            ttfbMs: number; domContentLoadedMs: number; loadMs: number; fcpMs: number;
            lcpMs: number; cls: number; inpMs: number; longTasks: number;
            resourceCount: number; totalTransferBytes: number; largeResources: string[];
          }>(
            browser,
            `() => {
              const nav = performance.getEntriesByType('navigation')[0];
              const paint = performance.getEntriesByName('first-contentful-paint')[0];
              const res = performance.getEntriesByType('resource');
              const totalTransferBytes = res.reduce((acc, r) => acc + (r.transferSize || 0), 0);
              const largeResources = res
                .filter((r) => (r.transferSize || 0) >= 262144)
                .map((r) => r.name.split('/').pop() + ' (' + Math.round(r.transferSize / 1024) + 'KB)');
              const obs = window.__rishviPerf || { lcp: 0, cls: 0, inp: 0, longTasks: 0 };
              return {
                ttfbMs: nav ? Math.round(nav.responseStart - nav.startTime) : 0,
                domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd - nav.startTime) : 0,
                loadMs: nav ? Math.round(nav.loadEventEnd - nav.startTime) : 0,
                fcpMs: paint ? Math.round(paint.startTime) : 0,
                lcpMs: obs.lcp || 0,
                cls: Number((obs.cls || 0).toFixed(4)),
                inpMs: obs.inp || 0,
                longTasks: obs.longTasks || 0,
                resourceCount: res.length,
                totalTransferBytes,
                largeResources: largeResources.slice(0, 10),
              };
            }`,
          );
          const maxLoad = opts.perfBudget?.maxLoadMs ?? 4000;
          const maxTtfb = opts.perfBudget?.maxTtfbMs ?? 1500;
          const maxApi = opts.perfBudget?.maxApiLatencyMs ?? 1000;
          const maxLcp = opts.perfBudget?.maxLcpMs ?? 2500;
          const maxCls = opts.perfBudget?.maxCls ?? 0.1;
          const sev: 'blocking' | 'warning' = opts.perfBudget?.blocking ? 'blocking' : 'warning';

          if (perf.loadMs > maxLoad) findings.push({ id: findingId(engine, 'load-budget', route, String(perf.loadMs)), engine, severity: sev, rule: 'load-budget', message: `Load time ${perf.loadMs}ms exceeded budget ${maxLoad}ms`, route });
          if (perf.ttfbMs > maxTtfb) findings.push({ id: findingId(engine, 'ttfb-budget', route, String(perf.ttfbMs)), engine, severity: sev, rule: 'ttfb-budget', message: `TTFB ${perf.ttfbMs}ms exceeded budget ${maxTtfb}ms`, route });
          if (perf.lcpMs > maxLcp) findings.push({ id: findingId(engine, 'lcp-budget', route, String(perf.lcpMs)), engine, severity: sev, rule: 'lcp-budget', message: `LCP ${perf.lcpMs}ms exceeded budget ${maxLcp}ms`, route });
          if (perf.cls > maxCls) findings.push({ id: findingId(engine, 'cls-budget', route, String(perf.cls)), engine, severity: sev, rule: 'cls-budget', message: `CLS ${perf.cls} exceeded budget ${maxCls}`, route });
          for (const lr of perf.largeResources) findings.push({ id: findingId(engine, 'large-resource', route, lr), engine, severity: 'warning', rule: 'large-resource', message: `Large resource >= 250KB: ${lr}`, route });
          for (const api of apiLatencies) {
            if (api.durationMs > maxApi) findings.push({ id: findingId(engine, 'slow-api', route, api.url), engine, severity: sev, rule: 'slow-api', message: `Slow API (${api.durationMs}ms > ${maxApi}ms): ${api.url}`, route });
          }
          for (const fr of failedResources) findings.push({ id: findingId(engine, 'failed-api', route, fr), engine, severity: 'warning', rule: 'failed-api', message: `Failed API request: ${fr}`, route });

          metrics = {
            ttfbMs: perf.ttfbMs, domContentLoadedMs: perf.domContentLoadedMs, loadMs: perf.loadMs,
            fcpMs: perf.fcpMs, lcpMs: perf.lcpMs, cls: perf.cls, inpMs: perf.inpMs,
            longTasks: perf.longTasks, resourceCount: perf.resourceCount,
            totalTransferBytes: perf.totalTransferBytes, apiCallsObserved: apiLatencies.length,
          };
          limitations = [
            'Browser-level timings are not a substitute for load, stress, or soak testing (k6/Locust/JMeter).',
            'INP is 0 when no interactive input events occurred during passive page load.',
          ];
          status = findings.some((f) => f.severity === 'blocking') ? 'FAIL' : findings.length > 0 ? 'WARN' : 'PASS';
        } else if (engine === 'security') {
          const headers = [...docHeaders.values()][0] ?? {};
          const sev: 'blocking' | 'warning' = opts.securityBlocking ? 'blocking' : 'warning';
          for (const h of ['content-security-policy', 'x-content-type-options', 'x-frame-options']) {
            if (!headers[h]) findings.push({ id: findingId(engine, 'missing-header', route, h), engine, severity: sev, rule: 'missing-header', message: `Missing recommended security header: ${h}`, route });
          }
          if (isHttps && !headers['strict-transport-security']) {
            findings.push({ id: findingId(engine, 'missing-hsts', route, 'hsts'), engine, severity: sev, rule: 'missing-hsts', message: 'Missing Strict-Transport-Security header on HTTPS response', route });
          }
          for (const corsMsg of [...new Set(apiCorsIssues)]) {
            findings.push({ id: findingId(engine, 'cors-wildcard-credentials', route, corsMsg), engine, severity: 'blocking', rule: 'cors-wildcard-credentials', message: corsMsg, route });
          }
          for (const mc of [...new Set(mixedContentUrls)]) {
            findings.push({ id: findingId(engine, 'mixed-content', route, mc), engine, severity: 'blocking', rule: 'mixed-content', message: `Mixed content loaded over HTTP on HTTPS page: ${mc}`, route });
          }

          const cookieRes = await cdp.send<{ cookies?: Array<{ name: string; httpOnly?: boolean; secure?: boolean; sameSite?: string }> }>('Storage.getCookies');
          for (const c of cookieRes.cookies ?? []) {
            if (/session|auth|token|jwt|sid/i.test(c.name) && !c.httpOnly) {
              findings.push({ id: findingId(engine, 'cookie-no-httponly', route, c.name), engine, severity: sev, rule: 'cookie-no-httponly', message: `Auth-like cookie "${c.name}" is missing HttpOnly`, route });
            }
            if (isHttps && !c.secure) {
              findings.push({ id: findingId(engine, 'cookie-no-secure', route, c.name), engine, severity: sev, rule: 'cookie-no-secure', message: `Cookie "${c.name}" is missing Secure flag on HTTPS`, route });
            }
            if (!c.sameSite) {
              findings.push({ id: findingId(engine, 'cookie-no-samesite', route, c.name), engine, severity: 'info', rule: 'cookie-no-samesite', message: `Cookie "${c.name}" has no explicit SameSite attribute`, route });
            }
          }

          const storageHits = await evalInPage<string[]>(
            browser,
            `() => {
              const hits = [];
              const jwtRe = /eyJ[A-Za-z0-9_-]{8,}\\.eyJ[A-Za-z0-9_-]{8,}\\./;
              for (const [label, store] of [['localStorage', window.localStorage], ['sessionStorage', window.sessionStorage]]) {
                for (let i = 0; i < store.length; i++) {
                  const k = store.key(i) || '';
                  const v = store.getItem(k) || '';
                  if (jwtRe.test(v)) hits.push(label + ':' + k + ' (JWT-like token)');
                  else if (/password|secret|private_key/i.test(k)) hits.push(label + ':' + k + ' (sensitive key name)');
                }
              }
              return hits;
            }`,
          );
          for (const hit of storageHits) findings.push({ id: findingId(engine, 'client-storage-secret', route, hit), engine, severity: sev, rule: 'client-storage-secret', message: `Sensitive-looking value in client storage: ${hit}`, route });
          for (const co of [...new Set(crossOriginCalls)]) findings.push({ id: findingId(engine, 'cross-origin-api', route, co), engine, severity: 'info', rule: 'cross-origin-api', message: `Cross-origin API call observed: ${co}`, route });

          metrics = { cookiesChecked: (cookieRes.cookies ?? []).length, crossOriginCallCount: crossOriginCalls.length, mixedContentCount: mixedContentUrls.length, findingCount: findings.length };
          limitations = ['Passive, non-destructive browser checks only; does not replace OWASP ZAP or specialist penetration testing.'];
          status = findings.some((f) => f.severity === 'blocking') ? 'FAIL' : findings.some((f) => f.severity === 'warning') ? 'WARN' : 'PASS';
        } else if (engine === 'visual') {
          fs.mkdirSync(baselinesDir, { recursive: true });
          restrictPermissions(baselinesDir, true);
          fs.mkdirSync(opts.outDir, { recursive: true });
          await stabilizeVisualPage(browser, opts.maskSelectors ?? []);
          await applyScreenshotRedaction(browser, opts.redactScreenshotSelectors ?? []);
          const shot = await cdp.send<{ data?: string }>('Page.captureScreenshot', { format: 'png' });
          await clearScreenshotRedaction(browser);
          const currentBuf = Buffer.from(shot.data ?? '', 'base64');
          const key = `visual-${slug(route)}.png`;
          const baselinePath = path.join(baselinesDir, key);
          const metaPath = `${baselinePath}.meta.json`;
          const currentPath = path.join(opts.outDir, `current-${key}`);
          fs.writeFileSync(currentPath, currentBuf);

          if (!fs.existsSync(baselinePath)) {
            if (opts.approveBaselines) {
              fs.writeFileSync(baselinePath, currentBuf);
              restrictPermissions(baselinePath, false);
              fs.writeFileSync(metaPath, JSON.stringify({ route, approvedAt: new Date().toISOString(), sha256: crypto.createHash('sha256').update(currentBuf).digest('hex'), version: 1 }, null, 2));
              metrics = { baselineCreated: true, diffPercent: 0, redacted: true };
              status = 'PASS';
            } else {
              // Never silently approve a new baseline!
              findings.push({ id: findingId(engine, 'baseline-missing', route, key), engine, severity: 'warning', rule: 'baseline-missing', message: `No approved visual baseline found for ${route}; re-run with --approve-baselines to approve`, route, evidence: path.basename(currentPath) });
              metrics = { baselineCreated: false, baselineMissing: true, redacted: true };
              status = 'WARN';
            }
          } else if (opts.approveBaselines) {
            const prevMeta = fs.existsSync(metaPath) ? (JSON.parse(fs.readFileSync(metaPath, 'utf8')) as { version?: number }) : {};
            fs.writeFileSync(baselinePath, currentBuf);
            restrictPermissions(baselinePath, false);
            fs.writeFileSync(metaPath, JSON.stringify({ route, approvedAt: new Date().toISOString(), sha256: crypto.createHash('sha256').update(currentBuf).digest('hex'), version: (prevMeta.version ?? 0) + 1 }, null, 2));
            metrics = { baselineUpdated: true, diffPercent: 0, redacted: true };
            status = 'PASS';
          } else {
            const baselineBuf = fs.readFileSync(baselinePath);
            const diff = comparePngBuffers(baselineBuf, currentBuf, 12);
            if (!diff.supported) {
              status = 'UNSUPPORTED';
              metrics = { supported: false };
            } else {
              metrics = { diffPercent: diff.diffPercent, changedPixels: diff.changedPixels, totalPixels: diff.totalPixels, sizeChanged: diff.sizeChanged, thresholdPercent: threshold, redacted: true };
              if (diff.sizeChanged || diff.diffPercent > threshold) {
                status = 'FAIL';
                findings.push({ id: findingId(engine, 'visual-regression', route, String(diff.diffPercent)), engine, severity: 'blocking', rule: 'visual-regression', message: diff.sizeChanged ? `Screenshot dimensions changed against baseline (${key})` : `Visual diff ${diff.diffPercent}% exceeded threshold ${threshold}% (${diff.changedPixels} pixels changed)`, route, evidence: path.basename(currentPath) });
              }
            }
          }
          limitations = ['Dynamic animations frozen and sensitive input selectors masked; external dynamic content may still require maskSelectors.'];
        } else if (engine === 'network') {
          // Test offline transition & recovery via raw CDP Network.emulateNetworkConditions
          let offlineExceptions = 0;
          const onExc = () => { offlineExceptions++; };
          cdp.on('Runtime.exceptionThrown', onExc);
          await cdp.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
          const offlineProbe = await evalInPage<{ failedGracefully: boolean }>(
            browser,
            `async () => {
              try {
                await fetch('/api/health');
                return { failedGracefully: false };
              } catch (_e) {
                return { failedGracefully: true };
              }
            }`,
          );
          await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50000, uploadThroughput: 20000 });
          const slowStart = Date.now();
          await evalInPage(browser, `() => fetch(window.location.pathname).then(()=>true).catch(()=>false)`);
          const slowMs = Date.now() - slowStart;
          await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

          if (!offlineProbe.failedGracefully) {
            findings.push({ id: findingId(engine, 'offline-not-simulated', route, 'fetch'), engine, severity: 'warning', rule: 'offline-not-simulated', message: 'Offline fetch did not reject as expected', route });
          }
          if (offlineExceptions > 0) {
            findings.push({ id: findingId(engine, 'offline-uncaught-exception', route, String(offlineExceptions)), engine, severity: 'blocking', rule: 'offline-uncaught-exception', message: `${offlineExceptions} uncaught exception(s) occurred during offline transition`, route });
          }
          metrics = { offlineRejectedCleanly: offlineProbe.failedGracefully, offlineExceptions, slowNetworkLatencyMs: slowMs };
          limitations = ['Tests browser-level offline transition and slow-network emulation; does not verify backend retry/idempotency logic without dedicated flows.'];
          status = offlineExceptions > 0 ? 'FAIL' : findings.length > 0 ? 'WARN' : 'PASS';
        } else if (engine === 'data-integrity') {
          const check = await evalInPage<{ badTokens: string[]; duplicateRows: number; initialTextLen: number }>(
            browser,
            `() => {
              const text = document.body ? document.body.innerText : '';
              const badTokens = [];
              for (const tok of ['NaN', 'Infinity', '[object Object]']) {
                if (text.includes(tok)) badTokens.push(tok);
              }
              const items = [...document.querySelectorAll('li, tbody tr')].map((el) => (el.innerText || '').trim()).filter(Boolean);
              const seen = new Set();
              let duplicateRows = 0;
              for (const it of items) {
                if (seen.has(it)) duplicateRows++;
                else seen.add(it);
              }
              return { badTokens, duplicateRows, initialTextLen: text.length };
            }`,
          );
          for (const tok of check.badTokens) {
            findings.push({ id: findingId(engine, 'corrupt-rendered-value', route, tok), engine, severity: 'blocking', rule: 'corrupt-rendered-value', message: `Rendered invalid value token "${tok}" in visible page text`, route });
          }
          if (check.duplicateRows > 0) {
            findings.push({ id: findingId(engine, 'duplicate-list-items', route, String(check.duplicateRows)), engine, severity: 'warning', rule: 'duplicate-list-items', message: `Detected ${check.duplicateRows} duplicate list/table row(s)`, route });
          }
          metrics = { badTokenCount: check.badTokens.length, duplicateRows: check.duplicateRows, initialTextLen: check.initialTextLen };
          limitations = ['Does not perform direct database queries; UI/API contract assertions should use assertApi in flows.'];
          status = check.badTokens.length > 0 ? 'FAIL' : check.duplicateRows > 0 ? 'WARN' : 'PASS';
        } else if (engine === 'localization') {
          const loc = await evalInPage<{ dir: string; lang: string; missingKeys: string[]; overflowUnderLocale: boolean }>(
            browser,
            `() => {
              const text = document.body ? document.body.innerText : '';
              const missingKeys = [];
              const re = /\\{\\{\\s*[a-zA-Z0-9_.-]+\\s*\\}\\}|\\bi18n\\.[a-zA-Z0-9_.-]+|MISSING_TRANSLATION/g;
              let m;
              while ((m = re.exec(text)) && missingKeys.length < 10) missingKeys.push(m[0]);
              return {
                dir: document.documentElement.getAttribute('dir') || 'ltr',
                lang: document.documentElement.getAttribute('lang') || '',
                missingKeys,
                overflowUnderLocale: document.documentElement.scrollWidth > window.innerWidth + 1,
              };
            }`,
          );
          for (const mk of loc.missingKeys) {
            findings.push({ id: findingId(engine, 'missing-translation', route, mk), engine, severity: 'blocking', rule: 'missing-translation', message: `Unresolved translation placeholder detected: ${mk}`, route });
          }
          if (loc.overflowUnderLocale) {
            findings.push({ id: findingId(engine, 'locale-overflow', route, opts.locale ?? 'default'), engine, severity: 'warning', rule: 'locale-overflow', message: `Horizontal overflow detected under locale "${opts.locale ?? 'default'}"`, route });
          }
          metrics = { lang: loc.lang, dir: loc.dir, missingKeyCount: loc.missingKeys.length, locale: opts.locale ?? 'default', timezone: opts.timezone ?? 'system' };
          limitations = ['Automated placeholder and layout checks cannot judge translation grammar or cultural appropriateness.'];
          status = loc.missingKeys.length > 0 ? 'FAIL' : loc.overflowUnderLocale ? 'WARN' : 'PASS';
        }

        const result: EngineResult = {
          engine,
          status,
          route,
          durationMs: Date.now() - t0,
          findings,
          metrics,
          limitations,
        };
        if (coverageMatrix) result.coverageMatrix = coverageMatrix;
        if (breakpoints) result.breakpoints = breakpoints;
        results.push(result);
      }
    } finally {
      await browser?.close();
    }
  }

  return results;
}
