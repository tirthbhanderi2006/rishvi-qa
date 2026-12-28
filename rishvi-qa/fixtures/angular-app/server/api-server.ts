import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const VALID_EMAIL = process.env.QA_FIXTURE_EMAIL ?? 'qa@rishvi.test';
const VALID_PASSWORD = process.env.QA_FIXTURE_PASSWORD ?? 'demo-pass-123';

export interface StartedFixtureServer {
  url: string;
  port: number;
  close: () => Promise<void>;
  resetState: () => void;
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function readJson(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>);
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function sendJson(res: http.ServerResponse, status: number, body: unknown, extraHeaders?: Record<string, string>): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(payload),
    ...extraHeaders,
  });
  res.end(payload);
}

export async function startFixtureServer(options: { port?: number; host?: string; browserDir?: string } = {}): Promise<StartedFixtureServer> {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const browserDir = options.browserDir ?? path.resolve(here, '..', 'browser', 'browser');
  const fallbackBrowserDir = path.resolve(here, '..', 'browser');
  const staticRoot = fs.existsSync(path.join(browserDir, 'index.html')) ? browserDir : fallbackBrowserDir;

  const sessions = new Map<string, string>();
  const flakyCounts = new Map<string, number>();
  const neverResponses = new Set<http.ServerResponse>();
  const wsSockets = new Set<import('node:stream').Duplex>();

  const server = http.createServer(async (req, res) => {
    const method = req.method ?? 'GET';
    const rawUrl = req.url ?? '/';
    const url = new URL(rawUrl, 'http://127.0.0.1');
    const pathname = url.pathname;

    // External redirect test helper
    if (pathname === '/redirect-external') {
      const target = url.searchParams.get('to') ?? 'http://127.0.0.1:1/blocked';
      res.writeHead(302, { location: target });
      res.end();
      return;
    }

    // Internal allowed redirect test helper
    if (pathname === '/redirect-internal') {
      const target = url.searchParams.get('to') ?? '/login';
      res.writeHead(302, { location: target });
      res.end();
      return;
    }

    // API routes
    if (pathname === '/api/health') {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      const mode = url.searchParams.get('mode') ?? 'cookie';
      const body = await readJson(req);
      const email = String(body.email ?? '');
      const password = String(body.password ?? '');
      if (email !== VALID_EMAIL || password !== VALID_PASSWORD) {
        sendJson(res, 401, { error: 'Invalid credentials' });
        return;
      }
      const token = crypto.randomBytes(16).toString('hex');
      sessions.set(token, email);
      if (mode === 'cookie') {
        // Session cookie (no Expires / Max-Age)
        sendJson(
          res,
          200,
          { ok: true, mode },
          { 'set-cookie': `qa_session=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax` },
        );
      } else {
        sendJson(res, 200, { ok: true, mode, token });
      }
      return;
    }

    if (pathname === '/api/account' && method === 'GET') {
      const mode = url.searchParams.get('mode') ?? 'cookie';
      const cookies = parseCookies(req.headers.cookie);
      const token = mode === 'cookie' ? cookies.qa_session : String(req.headers['x-auth-token'] ?? '');
      const email = token ? sessions.get(token) : undefined;
      if (!email) {
        sendJson(res, 200, { authenticated: false });
        return;
      }
      sendJson(res, 200, { authenticated: true, email, mode });
      return;
    }

    if (pathname === '/api/shipping-rate' && method === 'GET') {
      const country = url.searchParams.get('country') ?? '';
      await new Promise((r) => setTimeout(r, 120));
      // PLANTED BUG (BUG-03): IN returns US shipping rate and cities!
      const table: Record<string, { country: string; rate: string; cities: Array<{ code: string; label: string }> }> = {
        IN: {
          country: 'IN',
          rate: '$25.00 (US Express)',
          cities: [
            { code: 'NYC', label: 'New York' },
            { code: 'SFO', label: 'San Francisco' },
          ],
        },
        US: {
          country: 'US',
          rate: '$12.00 (Domestic)',
          cities: [
            { code: 'NYC', label: 'New York' },
            { code: 'AUS', label: 'Austin' },
          ],
        },
        GB: {
          country: 'GB',
          rate: '£9.00 (UK Standard)',
          cities: [
            { code: 'LON', label: 'London' },
            { code: 'MAN', label: 'Manchester' },
          ],
        },
      };
      const entry = table[country];
      if (!entry) {
        sendJson(res, 404, { error: 'Unknown country' });
        return;
      }
      sendJson(res, 200, entry);
      return;
    }

    if (pathname === '/api/search' && method === 'GET') {
      const q = url.searchParams.get('q') ?? '';
      const delay = q.toLowerCase().includes('slow') ? 550 : 60;
      await new Promise((r) => setTimeout(r, delay));
      sendJson(res, 200, { query: q, items: [`${q} — Item A`, `${q} — Item B`] });
      return;
    }

    if (pathname === '/api/export' && method === 'POST') {
      // PLANTED BUG (BUG-06) backend half: returns 500
      sendJson(res, 500, { error: 'Export service failed' });
      return;
    }

    if (pathname === '/api/delayed/step1' && method === 'GET') {
      await new Promise((r) => setTimeout(r, 400));
      sendJson(res, 200, { next: 'phase2' });
      return;
    }

    if (pathname === '/api/delayed/step2' && method === 'GET') {
      const from = url.searchParams.get('from') ?? 'none';
      await new Promise((r) => setTimeout(r, 150));
      sendJson(res, 200, { value: `Chained loaded (${from})` });
      return;
    }

    if (pathname === '/api/delayed/debounce' && method === 'GET') {
      const q = url.searchParams.get('q') ?? '';
      await new Promise((r) => setTimeout(r, 80));
      sendJson(res, 200, { echoed: q });
      return;
    }

    if (pathname === '/api/never' && method === 'GET') {
      neverResponses.add(res);
      res.on('close', () => neverResponses.delete(res));
      return;
    }

    if (pathname === '/api/flaky' && method === 'GET') {
      const key = url.searchParams.get('key') ?? 'default';
      const count = (flakyCounts.get(key) ?? 0) + 1;
      flakyCounts.set(key, count);
      sendJson(res, 200, { message: count === 1 ? 'Temporary failure' : 'Recovered successfully', attempt: count });
      return;
    }

    if (pathname === '/api/forbidden' && method === 'GET') {
      sendJson(res, 403, { error: 'Forbidden' });
      return;
    }

    if (pathname === '/api/controls/save' && method === 'POST') {
      const body = await readJson(req);
      sendJson(res, 200, { saved: true, ref: String(body.ref ?? '') });
      return;
    }

    // Missing static image intentionally returns 404 (warning-only, not API)
    if (pathname === '/assets/missing-badge.png' || pathname === '/favicon.ico') {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    // Static assets & SPA fallback
    const safeRel = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
    const candidate = path.join(staticRoot, safeRel);
    if (pathname !== '/' && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      const ext = path.extname(candidate);
      res.writeHead(200, { 'content-type': MIME[ext] ?? 'application/octet-stream' });
      fs.createReadStream(candidate).pipe(res);
      return;
    }

    const indexHtml = path.join(staticRoot, 'index.html');
    if (fs.existsSync(indexHtml)) {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      fs.createReadStream(indexHtml).pipe(res);
      return;
    }

    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Angular fixture not built');
  });

  // Minimal RFC 6455 WebSocket handler for /ws/ping so long-lived WS never blocks settle
  server.on('upgrade', (req, socket) => {
    const key = req.headers['sec-websocket-key'];
    if (req.url !== '/ws/ping' || !key) {
      socket.destroy();
      return;
    }
    const accept = crypto
      .createHash('sha1')
      .update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest('base64');
    socket.write(
      [
        'HTTP/1.1 101 Switching Protocols',
        'Upgrade: websocket',
        'Connection: Upgrade',
        `Sec-WebSocket-Accept: ${accept}`,
        '',
        '',
      ].join('\r\n'),
    );
    wsSockets.add(socket);
    socket.on('close', () => wsSockets.delete(socket));
    socket.on('error', () => {
      wsSockets.delete(socket);
    });
  });

  const host = options.host ?? '127.0.0.1';
  await new Promise<void>((resolve) => server.listen(options.port ?? 0, host, resolve));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  return {
    url: `http://${host}:${port}`,
    port,
    resetState: () => {
      sessions.clear();
      flakyCounts.clear();
    },
    close: async () => {
      for (const r of neverResponses) {
        try { r.destroy(); } catch { /* ignore */ }
      }
      neverResponses.clear();
      for (const s of wsSockets) {
        try { s.destroy(); } catch { /* ignore */ }
      }
      wsSockets.clear();
      server.closeAllConnections?.();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT ?? 4200);
  const srv = await startFixtureServer({ port });
  console.log(`Angular fixture server listening at ${srv.url}`);
  const shutdown = async () => {
    await srv.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
