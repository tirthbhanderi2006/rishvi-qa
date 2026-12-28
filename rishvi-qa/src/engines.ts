import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { launchBrowser, type BrowserHandle } from './browser.js';
import { UrlPolicy } from './policy.js';
import { Redactor } from './redact.js';
import { restrictPermissions } from './session.js';
import { SettleTracker, waitForSettle } from './settle.js';

export type EngineName = 'a11y' | 'responsive' | 'performance' | 'security' | 'visual';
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

export interface EngineResult {
  engine: EngineName;
  status: EngineStatus;
  route: string;
  durationMs: number;
  findings: EngineFinding[];
  metrics: Record<string, number | string | boolean>;
  limitations: string[];
}

export interface RunEnginesOptions {
  baseUrl: string;
  routes: string[];
  engines: EngineName[];
  allowHosts?: string[];
  outDir: string;
  baselinesDir?: string;
  approveBaselines?: boolean;
  visualDiffThresholdPct?: number;
  perfBudget?: {
    maxLoadMs?: number;
    maxTtfbMs?: number;
    maxApiLatencyMs?: number;
  };
  chromePath?: string;
  noSandbox?: boolean;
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

export function comparePngBuffers(baselineBuf: Buffer, currentBuf: Buffer, tolerance = 10): {
  supported: boolean;
  sizeChanged: boolean;
  diffPercent: number;
  changedPixels: number;
  totalPixels: number;
} {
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
    if (dr > tolerance || dg > tolerance || db > tolerance) {
      changed++;
    }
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
    awaitPromise: false,
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text ?? 'eval failed');
  }
  return res.result?.value as T;
}

const RESPONSIVE_PROFILES = [
  { name: 'desktop-1440', width: 1440, height: 900, mobile: false },
  { name: 'desktop-1366', width: 1366, height: 768, mobile: false },
  { name: 'tablet-768', width: 768, height: 1024, mobile: false },
  { name: 'mobile-390', width: 390, height: 844, mobile: true },
];

export async function runSpecializedEngines(opts: RunEnginesOptions): Promise<EngineResult[]> {
  const cwd = opts.cwd ?? process.cwd();
  const policy = new UrlPolicy(opts.allowHosts ?? []);
  const redactor = opts.redactor ?? new Redactor();
  const baselinesDir = opts.baselinesDir ?? path.join(cwd, '.rishvi-qa', 'baselines');
  const threshold = opts.visualDiffThresholdPct ?? 0.5;
  const results: EngineResult[] = [];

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
        commandTimeoutMs: 15000,
      });
      const { cdp } = browser;
      const settleTracker = new SettleTracker();
      const responseHeaders = new Map<string, Record<string, string>>();
      const requestTimes = new Map<string, { url: string; start: number; type: string }>();
      const apiLatencies: Array<{ url: string; durationMs: number }> = [];
      const crossOriginCalls: string[] = [];

      // Intercept doc requests for allowlist safety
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
        if ((type === 'XHR' || type === 'Fetch') && reqUrl.startsWith('http')) {
          try {
            if (new URL(reqUrl).origin !== baseOrigin) {
              crossOriginCalls.push(redactor.redactUrl(reqUrl));
            }
          } catch {
            /* ignore */
          }
        }
      });

      cdp.on('Network.responseReceived', (p) => {
        const id = String(p.requestId ?? '');
        const resp = (p.response as { url?: string; headers?: Record<string, string>; mimeType?: string } | undefined) ?? {};
        settleTracker.onResponseHeaders(id, resp.mimeType);
        if (resp.headers && p.type === 'Document') {
          const normalized: Record<string, string> = {};
          for (const [k, v] of Object.entries(resp.headers)) {
            normalized[k.toLowerCase()] = String(v);
          }
          responseHeaders.set(String(resp.url ?? ''), normalized);
        }
      });

      cdp.on('Network.loadingFinished', (p) => {
        const id = String(p.requestId ?? '');
        settleTracker.onRequestEnd(id);
        const meta = requestTimes.get(id);
        if (meta && (meta.type === 'XHR' || meta.type === 'Fetch')) {
          apiLatencies.push({ url: redactor.redactUrl(meta.url), durationMs: Date.now() - meta.start });
        }
      });
      cdp.on('Network.loadingFailed', (p) => settleTracker.onRequestEnd(String(p.requestId ?? '')));

      await cdp.send('Page.navigate', { url: startedUrl });
      await waitForSettle(settleTracker, {
        timeoutMs: opts.settleTimeoutMs ?? 10000,
        networkQuietMs: 220,
        domQuietMs: 120,
        redactor,
        checkDomReadyAndQuiet: async () =>
          evalInPage<boolean>(browser!, `() => document.readyState === 'complete'`),
      });

      for (const engine of opts.engines) {
        const t0 = Date.now();
        const findings: EngineFinding[] = [];
        let metrics: Record<string, number | string | boolean> = {};
        let limitations: string[] = [];
        let status: EngineStatus = 'PASS';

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
              for (const el of document.querySelectorAll('[id]')) {
                idCounts.set(el.id, (idCounts.get(el.id) || 0) + 1);
              }
              for (const [id, cnt] of idCounts) {
                if (cnt > 1) findings.push({ rule: 'duplicate-id', severity: 'blocking', message: 'Duplicate id "' + id + '" (' + cnt + ' elements)', selector: '#' + id });
              }
              for (const el of document.querySelectorAll('[tabindex]')) {
                const tv = Number(el.getAttribute('tabindex'));
                if (tv > 0) findings.push({ rule: 'tabindex-positive', severity: 'warning', message: 'Avoid positive tabindex="' + tv + '"' });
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
              // WCAG relative luminance contrast sampling on visible text blocks
              const parseRgb = (s) => {
                const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/.exec(s || '');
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
              for (const el of [...document.querySelectorAll('h1,h2,h3,p,a,button,label')].slice(0, 40)) {
                if (!(el.innerText || '').trim()) continue;
                const r = el.getBoundingClientRect();
                if (!r.width || !r.height) continue;
                const cs = window.getComputedStyle(el);
                const fg = parseRgb(cs.color);
                if (!fg) continue;
                const bg = getBg(el);
                const l1 = lum(fg);
                const l2 = lum(bg);
                const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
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
            'Automated checks do not replace manual WCAG 2.2 AA review, screen-reader testing, or keyboard focus-order verification.',
          ];
          status = findings.some((f) => f.severity === 'blocking') ? 'FAIL' : findings.length > 0 ? 'WARN' : 'PASS';
        } else if (engine === 'responsive') {
          let overflowCount = 0;
          let smallTouchCount = 0;
          for (const vp of RESPONSIVE_PROFILES) {
            await cdp.send('Emulation.setDeviceMetricsOverride', {
              width: vp.width,
              height: vp.height,
              deviceScaleFactor: 1,
              mobile: vp.mobile,
            });
            const check = await evalInPage<{ overflow: boolean; scrollWidth: number; innerWidth: number; smallTargets: string[] }>(
              browser,
              `(isMobile) => {
                const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
                const smallTargets = [];
                if (isMobile) {
                  for (const el of document.querySelectorAll('button, a[href], input:not([type=hidden]), select')) {
                    const r = el.getBoundingClientRect();
                    if (!r.width || !r.height) continue;
                    if (r.width < 28 || r.height < 28) {
                      smallTargets.push((el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 30) + ' (' + Math.round(r.width) + 'x' + Math.round(r.height) + ')');
                    }
                  }
                }
                return { overflow, scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth, smallTargets: smallTargets.slice(0, 10) };
              }`,
              vp.mobile,
            );
            if (check.overflow) {
              overflowCount++;
              findings.push({
                id: findingId(engine, 'horizontal-overflow', route, vp.name),
                engine,
                severity: 'blocking',
                rule: 'horizontal-overflow',
                message: `Horizontal overflow at ${vp.name} (${check.scrollWidth}px > ${check.innerWidth}px)`,
                route,
              });
            }
            for (const st of check.smallTargets) {
              smallTouchCount++;
              findings.push({
                id: findingId(engine, 'touch-target-size', route, `${vp.name}:${st}`),
                engine,
                severity: 'warning',
                rule: 'touch-target-size',
                message: `Small touch target at ${vp.name}: ${st}`,
                route,
              });
            }
          }
          // Reset viewport back to desktop
          await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
          metrics = { profilesTested: RESPONSIVE_PROFILES.length, overflowCount, smallTouchCount };
          limitations = ['Device emulation is distinct from real mobile/tablet device verification.'];
          status = overflowCount > 0 ? 'FAIL' : smallTouchCount > 0 ? 'WARN' : 'PASS';
        } else if (engine === 'performance') {
          const perf = await evalInPage<{
            ttfbMs: number;
            domContentLoadedMs: number;
            loadMs: number;
            fcpMs: number;
            resourceCount: number;
            totalTransferBytes: number;
          }>(
            browser,
            `() => {
              const nav = performance.getEntriesByType('navigation')[0];
              const paint = performance.getEntriesByName('first-contentful-paint')[0];
              const res = performance.getEntriesByType('resource');
              const totalTransferBytes = res.reduce((acc, r) => acc + (r.transferSize || 0), 0);
              return {
                ttfbMs: nav ? Math.round(nav.responseStart - nav.startTime) : 0,
                domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd - nav.startTime) : 0,
                loadMs: nav ? Math.round(nav.loadEventEnd - nav.startTime) : 0,
                fcpMs: paint ? Math.round(paint.startTime) : 0,
                resourceCount: res.length,
                totalTransferBytes,
              };
            }`,
          );
          const maxLoad = opts.perfBudget?.maxLoadMs ?? 4000;
          const maxTtfb = opts.perfBudget?.maxTtfbMs ?? 1500;
          const maxApi = opts.perfBudget?.maxApiLatencyMs ?? 1000;
          if (perf.loadMs > maxLoad) {
            findings.push({
              id: findingId(engine, 'load-budget', route, String(perf.loadMs)),
              engine,
              severity: 'warning',
              rule: 'load-budget',
              message: `Load time ${perf.loadMs}ms exceeded budget ${maxLoad}ms`,
              route,
            });
          }
          if (perf.ttfbMs > maxTtfb) {
            findings.push({
              id: findingId(engine, 'ttfb-budget', route, String(perf.ttfbMs)),
              engine,
              severity: 'warning',
              rule: 'ttfb-budget',
              message: `TTFB ${perf.ttfbMs}ms exceeded budget ${maxTtfb}ms`,
              route,
            });
          }
          for (const api of apiLatencies) {
            if (api.durationMs > maxApi) {
              findings.push({
                id: findingId(engine, 'slow-api', route, api.url),
                engine,
                severity: 'warning',
                rule: 'slow-api',
                message: `Slow API response (${api.durationMs}ms > ${maxApi}ms): ${api.url}`,
                route,
              });
            }
          }
          metrics = { ...perf, apiCallsObserved: apiLatencies.length };
          limitations = ['Browser-level timings are not a substitute for load, stress, or soak testing (k6/Locust/JMeter).'];
          status = findings.length > 0 ? 'WARN' : 'PASS';
        } else if (engine === 'security') {
          const docHeaders = [...responseHeaders.values()][0] ?? {};
          const recommended = ['content-security-policy', 'x-content-type-options', 'x-frame-options'];
          for (const h of recommended) {
            if (!docHeaders[h]) {
              findings.push({
                id: findingId(engine, 'missing-header', route, h),
                engine,
                severity: 'warning',
                rule: 'missing-header',
                message: `Missing recommended security header: ${h}`,
                route,
              });
            }
          }
          if (isHttps && !docHeaders['strict-transport-security']) {
            findings.push({
              id: findingId(engine, 'missing-hsts', route, 'hsts'),
              engine,
              severity: 'warning',
              rule: 'missing-hsts',
              message: 'Missing Strict-Transport-Security header on HTTPS response',
              route,
            });
          }

          const cookieRes = await cdp.send<{ cookies?: Array<{ name: string; httpOnly?: boolean; secure?: boolean; sameSite?: string }> }>(
            'Storage.getCookies',
          );
          for (const c of cookieRes.cookies ?? []) {
            if (/session|auth|token|jwt|sid/i.test(c.name) && !c.httpOnly) {
              findings.push({
                id: findingId(engine, 'cookie-no-httponly', route, c.name),
                engine,
                severity: 'warning',
                rule: 'cookie-no-httponly',
                message: `Auth-like cookie "${c.name}" is missing HttpOnly`,
                route,
              });
            }
            if (isHttps && !c.secure) {
              findings.push({
                id: findingId(engine, 'cookie-no-secure', route, c.name),
                engine,
                severity: 'warning',
                rule: 'cookie-no-secure',
                message: `Cookie "${c.name}" is missing Secure flag on HTTPS`,
                route,
              });
            }
          }

          const storageHits = await evalInPage<string[]>(
            browser,
            `() => {
              const hits = [];
              const jwtRe = /eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\./;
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
          for (const hit of storageHits) {
            findings.push({
              id: findingId(engine, 'client-storage-secret', route, hit),
              engine,
              severity: 'warning',
              rule: 'client-storage-secret',
              message: `Sensitive-looking value in client storage: ${hit}`,
              route,
            });
          }

          for (const co of [...new Set(crossOriginCalls)]) {
            findings.push({
              id: findingId(engine, 'cross-origin-api', route, co),
              engine,
              severity: 'info',
              rule: 'cross-origin-api',
              message: `Cross-origin API call observed: ${co}`,
              route,
            });
          }

          metrics = {
            cookiesChecked: (cookieRes.cookies ?? []).length,
            crossOriginCallCount: crossOriginCalls.length,
            findingCount: findings.length,
          };
          limitations = [
            'Passive, non-destructive browser checks only; does not replace OWASP ZAP scans or specialist penetration testing.',
          ];
          status = findings.some((f) => f.severity === 'blocking') ? 'FAIL' : findings.some((f) => f.severity === 'warning') ? 'WARN' : 'PASS';
        } else if (engine === 'visual') {
          fs.mkdirSync(baselinesDir, { recursive: true });
          restrictPermissions(baselinesDir, true);
          fs.mkdirSync(opts.outDir, { recursive: true });
          const shot = await cdp.send<{ data?: string }>('Page.captureScreenshot', { format: 'png' });
          const currentBuf = Buffer.from(shot.data ?? '', 'base64');
          const key = `visual-${slug(route)}.png`;
          const baselinePath = path.join(baselinesDir, key);
          const currentPath = path.join(opts.outDir, `current-${key}`);
          fs.writeFileSync(currentPath, currentBuf);

          if (!fs.existsSync(baselinePath) || opts.approveBaselines) {
            fs.writeFileSync(baselinePath, currentBuf);
            restrictPermissions(baselinePath, false);
            metrics = { baselineCreated: true, diffPercent: 0 };
            status = 'PASS';
          } else {
            const baselineBuf = fs.readFileSync(baselinePath);
            const diff = comparePngBuffers(baselineBuf, currentBuf, 12);
            if (!diff.supported) {
              status = 'UNSUPPORTED';
              metrics = { supported: false };
            } else {
              metrics = {
                diffPercent: diff.diffPercent,
                changedPixels: diff.changedPixels,
                totalPixels: diff.totalPixels,
                sizeChanged: diff.sizeChanged,
                thresholdPercent: threshold,
              };
              if (diff.sizeChanged || diff.diffPercent > threshold) {
                status = 'FAIL';
                findings.push({
                  id: findingId(engine, 'visual-regression', route, String(diff.diffPercent)),
                  engine,
                  severity: 'blocking',
                  rule: 'visual-regression',
                  message: diff.sizeChanged
                    ? `Screenshot dimensions changed against baseline (${key})`
                    : `Visual diff ${diff.diffPercent}% exceeded threshold ${threshold}% (${diff.changedPixels} pixels changed)`,
                  route,
                  evidence: path.basename(currentPath),
                });
              }
            }
          }
          limitations = [
            'Pixel comparison detects visual drift against approved baselines; dynamic timestamps or animations may require stable test data.',
          ];
        }

        results.push({
          engine,
          status,
          route,
          durationMs: Date.now() - t0,
          findings,
          metrics,
          limitations,
        });
      }
    } finally {
      await browser?.close();
    }
  }

  return results;
}
