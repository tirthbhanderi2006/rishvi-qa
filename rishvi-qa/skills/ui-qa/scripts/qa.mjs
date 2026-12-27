#!/usr/bin/env node
// UI QA runner over raw CDP. No dependencies. Needs Node 22+ and Chrome/Chromium.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (n) => args.flatMap((a, i) => (a === n ? [args[i + 1]] : []));
const OUT = path.resolve(opt('--out')[0] ?? 'qa-report');
const VIEWPORTS = { desktop: [1440, 900], mobile: [390, 844] };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const die = (verdict, msg, code) => { console.error(`${verdict}: ${msg}`); process.exit(code); };

const chrome = [process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
if (!chrome) die('ERROR', 'Chrome not found; set CHROME_PATH', 3);

const spec = JSON.parse(fs.readFileSync(args[0], 'utf8'));
const allowed = ['localhost', '127.0.0.1', ...opt('--allow')];
const resolve = (u) => {
  const url = new URL(u, spec.baseUrl);
  if (!['http:', 'https:'].includes(url.protocol) || !allowed.includes(url.hostname))
    die('BLOCKED', `host not allowed: ${url.hostname}`, 2);
  return url.href;
};

async function launch([width, height]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-'));
  const flags = ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run'];
  if (process.env.QA_NO_SANDBOX) flags.push('--no-sandbox');
  const proc = spawn(chrome, [...flags, 'about:blank'], { stdio: 'ignore' });
  const close = async () => {
    const gone = new Promise((r) => proc.once('exit', r));
    proc.kill(); await Promise.race([gone, sleep(3000)]);
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  };
  const portFile = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
  await sleep(100);
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });

  let id = 0; const pending = new Map(); const issues = []; const urls = new Map();
  const add = (type, detail) => issues.push({ type, detail: String(detail).slice(0, 300) });
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data), p = m.params;
    if (m.id) { const w = pending.get(m.id); pending.delete(m.id); return m.error ? w?.j(new Error(m.error.message)) : w?.r(m.result); }
    if (m.method === 'Runtime.exceptionThrown') add('exception', p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && p.type === 'error') add('console', p.args.map((a) => a.value ?? a.description).join(' '));
    if (m.method === 'Network.requestWillBeSent') urls.set(p.requestId, p.request.url);
    if (m.method === 'Network.responseReceived' && p.response.status >= 400) add(p.response.status >= 500 ? 'http5xx' : 'http4xx', `${p.response.status} ${p.response.url}`);
    if (m.method === 'Network.loadingFailed' && !p.canceled) add('network', `${p.errorText} ${urls.get(p.requestId) ?? ''}`);
  };
  const send = (method, params = {}) => new Promise((r, j) => {
    const n = ++id; pending.set(n, { r, j });
    setTimeout(() => pending.delete(n) && j(new Error(`timeout: ${method}`)), 15000).unref();
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  for (const d of ['Page', 'Runtime', 'Network']) await send(`${d}.enable`);
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
  return { send, issues, close };
}

async function run(flow, vp) {
  const b = await launch(VIEWPORTS[vp]);
  const js = async (fn, ...a) => (await b.send('Runtime.evaluate', {
    expression: `(${fn})(...${JSON.stringify(a)})`, returnByValue: true })).result.value;
  const until = async (label, check) => {
    for (const end = Date.now() + 8000; Date.now() < end; await sleep(150)) {
      const v = await check().catch(() => null); if (v) return v;
    }
    throw new Error(`not met: ${label}`);
  };
  // visible, enabled and not covered by another element
  const target = (sel) => until(`usable element ${sel}`, () => js((s) => {
    const e = document.querySelector(s); if (!e || e.disabled) return null;
    e.scrollIntoView({ block: 'center', inline: 'center' });
    const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    const top = document.elementFromPoint(x, y);
    return r.width && r.height && (e === top || e.contains(top)) ? { x, y } : null;
  }, sel));
  const res = { name: flow.name, viewport: vp, critical: !!flow.critical, status: 'PASS', error: '', step: '' };
  try {
    for (const step of flow.steps) {
      const [[kind, v]] = Object.entries(step);
      res.step = `${kind} ${Array.isArray(v) ? v[0] : v}`;
      if (kind === 'goto') {
        const { errorText } = await b.send('Page.navigate', { url: resolve(v) });
        if (errorText) throw new Error(errorText);
        await until('page load', () => js(() => document.readyState === 'complete'));
      } else if (kind === 'click' || kind === 'fill') {
        const sel = kind === 'fill' ? v[0] : v;
        const at = { ...(await target(sel)), button: 'left', clickCount: 1 };
        for (const type of ['mousePressed', 'mouseReleased']) await b.send('Input.dispatchMouseEvent', { type, ...at });
        if (kind === 'fill') {
          const value = v[1].startsWith('$ENV:') ? process.env[v[1].slice(5)] : v[1];
          if (value === undefined) throw new Error(`missing variable ${v[1]}`);
          await js((s) => { const e = document.querySelector(s); e.focus(); e.value = ''; e.dispatchEvent(new Event('input', { bubbles: true })); }, sel);
          await b.send('Input.insertText', { text: value });
          await js((s) => document.querySelector(s).blur(), sel);
        }
      } else if (kind === 'press') {
        const k = { Enter: [13, '\r'], Tab: [9, '\t'] }[v];
        if (!k) throw new Error(`unsupported key ${v}`);
        await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: v, windowsVirtualKeyCode: k[0], text: k[1] });
        await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: v, windowsVirtualKeyCode: k[0] });
      } else if (kind === 'expectText') await until(res.step, () => js((t) => document.body.innerText.includes(t), v));
      else if (kind === 'expectUrl') await until(res.step, () => js((t) => location.href.includes(t), v));
      else if (kind === 'expectVisible') await target(v);
      else throw new Error(`unknown step ${kind}`);
    }
    if (!flow.steps.some((s) => Object.keys(s)[0].startsWith('expect'))) res.status = 'NOT VERIFIED';
  } catch (e) { res.status = 'FAIL'; res.error = e.message; }
  await sleep(500);
  try {
    for (const w of await js(() => {
      const out = [];
      if (document.documentElement.scrollWidth > innerWidth + 1) out.push('horizontal overflow');
      for (const e of document.querySelectorAll('input:not([type=hidden]),select,textarea'))
        if (!e.labels?.length && !e.ariaLabel && !e.getAttribute('aria-labelledby')) out.push('unlabeled field ' + (e.name || e.id || e.type));
      for (const i of document.querySelectorAll('img:not([alt])')) out.push('image without alt ' + i.src);
      return out;
    })) b.issues.push({ type: 'ui', detail: w });
    const { data } = await b.send('Page.captureScreenshot');
    res.shot = `${vp}-${flow.name.replace(/\W+/g, '-')}.png`;
    fs.writeFileSync(path.join(OUT, res.shot), data, 'base64');
  } finally { res.issues = b.issues; await b.close(); }
  return res;
}

if (!spec.flows?.length) die('BLOCKED', 'no flows to run', 2);
fs.mkdirSync(OUT, { recursive: true });
try { await fetch(resolve(spec.baseUrl), { signal: AbortSignal.timeout(10000) }); }
catch { die('BLOCKED', `app not reachable at ${spec.baseUrl}`, 2); }

const results = [];
try {
  for (const flow of spec.flows) for (const vp of Object.keys(VIEWPORTS)) {
    let r = await run(flow, vp);
    if (r.status === 'FAIL') {
      const again = await run(flow, vp);
      r = again.status === 'PASS' ? { ...r, status: 'FLAKY' } : again;
    }
    results.push(r);
    console.log(r.status, vp, r.name);
  }
} catch (e) { die('ERROR', e.message, 3); }

const has = (r, ...t) => r.issues.some((i) => t.includes(i.type));
const fail = results.some((r) => (r.critical && r.status === 'FAIL') || has(r, 'exception', 'http5xx'));
const partial = results.some((r) => r.status !== 'PASS' || r.issues.length);
const verdict = fail ? 'FAIL' : partial ? 'PARTIAL' : 'PASS';
const md = [`# QA report: ${verdict}`, `${spec.baseUrl} · ${new Date().toISOString()}`, '',
  `${results.filter((r) => r.status === 'PASS').length}/${results.length} flow runs passed.`, '',
  ...results.flatMap((r) => [`## ${r.status}: ${r.name} (${r.viewport}${r.critical ? ', critical' : ''})`,
    r.error ? `- Failed at \`${r.step}\`: ${r.error}` : '',
    ...[...new Set(r.issues.map((i) => `- ${i.type}: ${i.detail}`))],
    r.shot ? `- Screenshot: ${r.shot}` : '', '']),
  '## Not tested', 'Anything outside these flows, visual baselines, full accessibility, performance, security, Firefox, Safari, real devices.'];
fs.writeFileSync(path.join(OUT, 'report.md'), md.join('\n'));
console.log(`Verdict: ${verdict} → ${path.join(OUT, 'report.md')}`);
process.exit(verdict === 'PASS' ? 0 : 1);
