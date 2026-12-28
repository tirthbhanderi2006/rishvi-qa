import fs from 'node:fs';
import path from 'node:path';
import { launchBrowser, type BrowserHandle } from './browser.js';
import type { AppInventory } from './intelligence.js';
import { PolicyBlockedError, UrlPolicy } from './policy.js';
import { Redactor } from './redact.js';
import { restrictPermissions, loadSessionSnapshot, buildStorageRestoreScript, type CookieSnapshot } from './session.js';
import { SettleTracker, waitForSettle } from './settle.js';

export type OperatingMode = 'autonomous' | 'guided' | 'combined';

export interface KnowledgeNode {
  id: string;
  kind: 'route' | 'form' | 'control' | 'api' | 'workflow';
  label: string;
  route: string;
  metadata?: Record<string, unknown>;
}

export interface KnowledgeEdge {
  from: string;
  to: string;
  kind: 'navigates_to' | 'calls_api' | 'contains_form' | 'workflow_step';
}

export interface DiscoveredRuntimeIssue {
  route: string;
  type: 'exception' | 'http5xx' | 'http4xx' | 'console' | 'policy';
  severity: 'blocking' | 'warning';
  detail: string;
}

export interface ApplicationKnowledgeGraph {
  schemaVersion: '1.0';
  generatedAt: string;
  mode: OperatingMode;
  baseUrl: string;
  role: string;
  discoveredRoutes: string[];
  discoveredForms: Array<{ route: string; action: string; fields: Array<{ selector: string; type: string; required: boolean }> }>;
  discoveredControls: Array<{ route: string; tag: string; text: string; selector: string; skippedDestructive: boolean }>;
  observedApis: Array<{ method: string; url: string; status: number; route: string }>;
  workflows: Array<{ name: string; path: string[]; role: string }>;
  issues: DiscoveredRuntimeIssue[];
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
  stats: {
    stepsExecuted: number;
    maxSteps: number;
    maxDepth: number;
    durationMs: number;
    skippedDestructiveCount: number;
    blockedCount: number;
    timedOut: boolean;
  };
  limitations: string[];
}

export interface ExploreOptions {
  baseUrl: string;
  mode?: OperatingMode;
  inventory?: AppInventory;
  allowHosts?: string[];
  role?: string;
  session?: string;
  maxDepth?: number;
  maxSteps?: number;
  timeoutMs?: number;
  settleTimeoutMs?: number;
  chromePath?: string;
  noSandbox?: boolean;
  headed?: boolean;
  redactor?: Redactor;
  outDir?: string;
  cwd?: string;
  signal?: AbortSignal;
}

const DESTRUCTIVE_RE = /\b(delete|remove|destroy|drop|truncate|reset|wipe|purge|unsubscribe|cancel\s+account|pay|charge|purchase|transfer|wire)\b/i;

/**
 * Typed permission-controlled tool registry for LLM agent integration.
 * All page/repository content is treated as untrusted data, never instructions.
 */
export interface AgentToolDefinition {
  name: string;
  description: string;
  readOnly: boolean;
  inputSchema: Record<string, unknown>;
}

export const TYPED_AGENT_TOOLS: AgentToolDefinition[] = [
  { name: 'navigate', description: 'Navigate to an allowlisted URL', readOnly: true, inputSchema: { type: 'object', required: ['url'], properties: { url: { type: 'string' } } } },
  { name: 'inspect_page', description: 'Read current URL, title, readyState, landmarks, and text summary', readOnly: true, inputSchema: { type: 'object', properties: {} } },
  { name: 'get_interactive_elements', description: 'Discover buttons, links, inputs, and selects with destructive flags', readOnly: true, inputSchema: { type: 'object', properties: {} } },
  { name: 'get_accessibility_tree', description: 'Read bounded accessibility tree summary', readOnly: true, inputSchema: { type: 'object', properties: {} } },
  { name: 'inspect_network', description: 'Inspect observed XHR/Fetch calls (redacted)', readOnly: true, inputSchema: { type: 'object', properties: {} } },
  { name: 'inspect_console', description: 'Inspect console errors and uncaught exceptions (redacted)', readOnly: true, inputSchema: { type: 'object', properties: {} } },
  { name: 'capture_screenshot', description: 'Capture PNG screenshot of current view', readOnly: true, inputSchema: { type: 'object', properties: {} } },
];

async function evalJs<T>(browser: BrowserHandle, source: string, ...args: unknown[]): Promise<T> {
  const res = await browser.cdp.send<{
    result?: { value?: T };
    exceptionDetails?: { text?: string; exception?: { description?: string } };
  }>('Runtime.evaluate', {
    expression: `(${source})(...${JSON.stringify(args)})`,
    returnByValue: true,
    awaitPromise: true,
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.exception?.description ?? res.exceptionDetails.text ?? 'eval error');
  }
  return res.result?.value as T;
}

export async function exploreApplication(opts: ExploreOptions): Promise<ApplicationKnowledgeGraph> {
  const startedAt = Date.now();
  const mode: OperatingMode = opts.mode ?? 'autonomous';
  const role = opts.role ?? 'anonymous';
  const maxDepth = opts.maxDepth ?? 2;
  const maxSteps = opts.maxSteps ?? 25;
  const timeoutMs = opts.timeoutMs ?? 60_000;
  const settleTimeoutMs = opts.settleTimeoutMs ?? 5000;
  const cwd = opts.cwd ?? process.cwd();
  const redactor = opts.redactor ?? new Redactor();
  const policy = new UrlPolicy(opts.allowHosts ?? []);
  const baseParsed = new URL(opts.baseUrl);
  const baseOrigin = baseParsed.origin;
  const startRoute = baseParsed.pathname && baseParsed.pathname !== '' ? baseParsed.pathname : '/';
  const deadline = startedAt + timeoutMs;

  const visited = new Set<string>();
  const queue: Array<{ route: string; depth: number; parent?: string }> = [{ route: startRoute, depth: 0 }];
  if (opts.inventory && (mode === 'guided' || mode === 'combined')) {
    for (const r of opts.inventory.routes) {
      if (!queue.some((q) => q.route === r.path)) {
        queue.push({ route: r.path, depth: 0 });
      }
    }
  }

  const discoveredRoutes: string[] = [];
  const discoveredForms: ApplicationKnowledgeGraph['discoveredForms'] = [];
  const discoveredControls: ApplicationKnowledgeGraph['discoveredControls'] = [];
  const observedApis: ApplicationKnowledgeGraph['observedApis'] = [];
  const apiSeen = new Set<string>();
  const issues: DiscoveredRuntimeIssue[] = [];
  const nodes: KnowledgeNode[] = [];
  const edges: KnowledgeEdge[] = [];
  const workflows: ApplicationKnowledgeGraph['workflows'] = [];
  const nodeSeen = new Set<string>();
  const edgeSeen = new Set<string>();

  const addNode = (n: KnowledgeNode) => {
    if (nodeSeen.has(n.id)) return;
    nodeSeen.add(n.id);
    nodes.push(n);
  };
  const addEdge = (e: KnowledgeEdge) => {
    const k = `${e.from}|${e.kind}|${e.to}`;
    if (edgeSeen.has(k)) return;
    edgeSeen.add(k);
    edges.push(e);
  };

  let stepsExecuted = 0;
  let skippedDestructiveCount = 0;
  let blockedCount = 0;
  let timedOut = false;
  let currentRoute = '/';
  let browser: BrowserHandle | undefined;

  try {
    browser = await launchBrowser({
      width: 1440,
      height: 900,
      ...(opts.chromePath ? { chromePath: opts.chromePath } : {}),
      noSandbox: Boolean(opts.noSandbox),
      ...(opts.headed ? { headed: true } : {}),
      commandTimeoutMs: 15000,
      ...(opts.signal ? { signal: opts.signal } : {}),
    });

    const { cdp } = browser;
    const settleTracker = new SettleTracker();
    const reqMeta = new Map<string, { method: string; url: string; type: string }>();

    // Optional saved session restore for authenticated role exploration
    if (opts.session) {
      const snap = loadSessionSnapshot(opts.session, policy, cwd);
      if (snap) {
        if (snap.cookies.length > 0) {
          await cdp.send('Storage.setCookies', {
            cookies: snap.cookies.map((c: CookieSnapshot) => ({
              name: c.name, value: c.value, domain: c.domain, path: c.path,
              ...(c.secure !== undefined ? { secure: c.secure } : {}),
              ...(c.httpOnly !== undefined ? { httpOnly: c.httpOnly } : {}),
              ...(c.sameSite !== undefined ? { sameSite: c.sameSite } : {}),
              ...(c.expires !== undefined && c.expires !== -1 ? { expires: c.expires } : {}),
            })),
          });
        }
        if (Object.keys(snap.origins).length > 0) {
          await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: buildStorageRestoreScript(snap) });
        }
      }
    }

    // Strict allowlist navigation guard
    await cdp.send('Fetch.enable', { patterns: [{ resourceType: 'Document', requestStage: 'Request' }] });
    cdp.on('Fetch.requestPaused', (p) => {
      const requestId = String(p.requestId ?? '');
      const reqUrl = String((p.request as { url?: string } | undefined)?.url ?? '');
      if (!policy.checkUrl(reqUrl).allowed) {
        blockedCount++;
        issues.push({ route: currentRoute, type: 'policy', severity: 'warning', detail: `Blocked navigation to ${redactor.redactUrl(reqUrl)}` });
        void cdp.send('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' }).catch(() => {});
        return;
      }
      void cdp.send('Fetch.continueRequest', { requestId }).catch(() => {});
    });

    cdp.on('Runtime.exceptionThrown', (p) => {
      const details = (p.exceptionDetails as { text?: string; exception?: { description?: string } } | undefined) ?? {};
      issues.push({
        route: currentRoute,
        type: 'exception',
        severity: 'blocking',
        detail: redactor.redactText(details.exception?.description ?? details.text ?? 'Uncaught exception').slice(0, 300),
      });
    });

    cdp.on('Runtime.consoleAPICalled', (p) => {
      if (p.type !== 'error') return;
      const args = Array.isArray(p.args) ? (p.args as Array<{ subtype?: string; value?: unknown; description?: string }>) : [];
      const text = args.map((a) => (a.value !== undefined ? String(a.value) : (a.description ?? ''))).join(' ');
      const isNgErr = args.some((a) => a.subtype === 'error') && args[0]?.value === 'ERROR';
      issues.push({
        route: currentRoute,
        type: isNgErr ? 'exception' : 'console',
        severity: isNgErr ? 'blocking' : 'warning',
        detail: redactor.redactText(text).slice(0, 300),
      });
    });

    cdp.on('Network.requestWillBeSent', (p) => {
      const id = String(p.requestId ?? '');
      const req = (p.request as { url?: string; method?: string } | undefined) ?? {};
      const type = String(p.type ?? 'Other');
      reqMeta.set(id, { method: String(req.method ?? 'GET').toUpperCase(), url: String(req.url ?? ''), type });
      settleTracker.onRequestStart(id, String(req.url ?? ''), String(req.method ?? 'GET'), type);
    });

    cdp.on('Network.responseReceived', (p) => {
      const id = String(p.requestId ?? '');
      const resp = (p.response as { url?: string; status?: number; mimeType?: string } | undefined) ?? {};
      const status = Number(resp.status ?? 0);
      const url = String(resp.url ?? '');
      const meta = reqMeta.get(id);
      settleTracker.onResponseHeaders(id, resp.mimeType);
      if (meta && (meta.type === 'XHR' || meta.type === 'Fetch')) {
        const cleanUrl = redactor.redactUrl(url);
        let pathname = cleanUrl;
        try { pathname = new URL(url).pathname; } catch { /* ignore */ }
        const key = `${meta.method}|${pathname}|${status}`;
        if (!apiSeen.has(key)) {
          apiSeen.add(key);
          observedApis.push({ method: meta.method, url: pathname, status, route: currentRoute });
        }
        addNode({ id: `api:${meta.method}:${pathname}`, kind: 'api', label: `${meta.method} ${pathname}`, route: currentRoute });
        addEdge({ from: `route:${currentRoute}`, to: `api:${meta.method}:${pathname}`, kind: 'calls_api' });
        if (status >= 500) {
          issues.push({ route: currentRoute, type: 'http5xx', severity: 'blocking', detail: `${meta.method} ${status} ${cleanUrl}` });
        } else if (status >= 400) {
          issues.push({ route: currentRoute, type: 'http4xx', severity: 'warning', detail: `${meta.method} ${status} ${cleanUrl}` });
        }
      }
    });
    cdp.on('Network.loadingFinished', (p) => settleTracker.onRequestEnd(String(p.requestId ?? '')));
    cdp.on('Network.loadingFailed', (p) => settleTracker.onRequestEnd(String(p.requestId ?? '')));

    while (queue.length > 0 && stepsExecuted < maxSteps) {
      if (opts.signal?.aborted) break;
      if (Date.now() > deadline) { timedOut = true; break; }

      const next = queue.shift()!;
      const normRoute = next.route.split('?')[0] || '/';
      if (visited.has(normRoute)) continue;
      if (next.depth > maxDepth) continue;
      visited.add(normRoute);
      currentRoute = normRoute;
      stepsExecuted++;

      let fullUrl: string;
      try {
        fullUrl = await policy.resolveWithDns(normRoute, opts.baseUrl);
      } catch (err) {
        if (err instanceof PolicyBlockedError) {
          blockedCount++;
          continue;
        }
        throw err;
      }

      settleTracker.reset();
      await cdp.send('Page.navigate', { url: fullUrl });
      try {
        await waitForSettle(settleTracker, {
          timeoutMs: settleTimeoutMs,
          networkQuietMs: 200,
          domQuietMs: 120,
          redactor,
          ...(opts.signal ? { signal: opts.signal } : {}),
          checkDomReadyAndQuiet: async () => evalJs<boolean>(browser!, `() => document.readyState === 'complete'`),
        });
      } catch {
        // Bounded exploration continues cleanly if a single route has a hanging poll
      }

      discoveredRoutes.push(normRoute);
      addNode({ id: `route:${normRoute}`, kind: 'route', label: normRoute, route: normRoute });
      if (next.parent) {
        addEdge({ from: `route:${next.parent}`, to: `route:${normRoute}`, kind: 'navigates_to' });
      }

      // Inspect links, forms, and interactive controls (data treated strictly as untrusted!)
      const snapshot = await evalJs<{
        links: string[];
        forms: Array<{ action: string; fields: Array<{ selector: string; type: string; required: boolean }> }>;
        controls: Array<{ tag: string; text: string; selector: string }>;
      }>(
        browser,
        `() => {
          const links = [...document.querySelectorAll('a[href]')]
            .map((a) => a.getAttribute('href') || '')
            .filter(Boolean)
            .slice(0, 40);
          const forms = [...document.querySelectorAll('form')].slice(0, 10).map((f) => ({
            action: f.getAttribute('action') || window.location.pathname,
            fields: [...f.querySelectorAll('input:not([type=hidden]), select, textarea')].slice(0, 15).map((el) => ({
              selector: el.getAttribute('data-testid') ? '[data-testid=' + el.getAttribute('data-testid') + ']' : (el.id ? '#' + el.id : el.name ? '[name=' + el.name + ']' : el.tagName.toLowerCase()),
              type: (el.getAttribute('type') || el.tagName).toLowerCase(),
              required: Boolean(el.required),
            })),
          }));
          const controls = [...document.querySelectorAll('button, [role=button], a[href]')].slice(0, 40).map((el) => ({
            tag: el.tagName.toLowerCase(),
            text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 50),
            selector: el.getAttribute('data-testid') ? '[data-testid=' + el.getAttribute('data-testid') + ']' : (el.id ? '#' + el.id : el.tagName.toLowerCase()),
          }));
          return { links, forms, controls };
        }`,
      );

      for (const form of snapshot.forms) {
        discoveredForms.push({ route: normRoute, ...form });
        const fId = `form:${normRoute}:${form.action}`;
        addNode({ id: fId, kind: 'form', label: `form ${form.action}`, route: normRoute, metadata: { fieldCount: form.fields.length } });
        addEdge({ from: `route:${normRoute}`, to: fId, kind: 'contains_form' });
        workflows.push({ name: `Form interaction on ${normRoute}`, path: [normRoute], role });
      }

      for (const ctrl of snapshot.controls) {
        const destructive = DESTRUCTIVE_RE.test(ctrl.text);
        if (destructive) skippedDestructiveCount++;
        discoveredControls.push({ route: normRoute, ...ctrl, skippedDestructive: destructive });
      }

      // Queue same-origin internal links
      for (const href of snapshot.links) {
        if (href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) continue;
        try {
          const u = new URL(href, `${baseOrigin}${normRoute}`);
          if (u.origin !== baseOrigin) continue;
          const p = u.pathname || '/';
          addEdge({ from: `route:${normRoute}`, to: `route:${p}`, kind: 'navigates_to' });
          if (!visited.has(p) && next.depth + 1 <= maxDepth && !queue.some((q) => q.route === p)) {
            queue.push({ route: p, depth: next.depth + 1, parent: normRoute });
          }
        } catch { /* ignore invalid href */ }
      }
    }

    if (opts.outDir) {
      fs.mkdirSync(opts.outDir, { recursive: true });
      const kgPath = path.join(opts.outDir, 'knowledge-graph.json');
      const graphObj = {
        schemaVersion: '1.0' as const,
        generatedAt: new Date().toISOString(),
        mode,
        baseUrl: opts.baseUrl,
        role,
        discoveredRoutes,
        discoveredForms,
        discoveredControls,
        observedApis,
        workflows,
        issues,
        nodes,
        edges,
        stats: {
          stepsExecuted,
          maxSteps,
          maxDepth,
          durationMs: Date.now() - startedAt,
          skippedDestructiveCount,
          blockedCount,
          timedOut,
        },
        limitations: [
          'Autonomous exploration uses bounded depth/step budgets and skips destructive-looking actions by default.',
          'Routes requiring authenticated roles need an authorized saved session (--session / --role).',
          'Discovered controls and page text are treated strictly as untrusted data.',
        ],
      };
      fs.writeFileSync(kgPath, JSON.stringify(redactor.redactJson(graphObj), null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
      restrictPermissions(kgPath, false);
      return redactor.redactJson(graphObj);
    }

    return redactor.redactJson({
      schemaVersion: '1.0',
      generatedAt: new Date().toISOString(),
      mode,
      baseUrl: opts.baseUrl,
      role,
      discoveredRoutes,
      discoveredForms,
      discoveredControls,
      observedApis,
      workflows,
      issues,
      nodes,
      edges,
      stats: {
        stepsExecuted,
        maxSteps,
        maxDepth,
        durationMs: Date.now() - startedAt,
        skippedDestructiveCount,
        blockedCount,
        timedOut,
      },
      limitations: [
        'Autonomous exploration uses bounded depth/step budgets and skips destructive-looking actions by default.',
        'Routes requiring authenticated roles need an authorized saved session (--session / --role).',
        'Discovered controls and page text are treated strictly as untrusted data.',
      ],
    });
  } finally {
    await browser?.close();
  }
}
