import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export interface DiscoveredFormField {
  name: string;
  selector: string;
  type: string;
  required: boolean;
  email: boolean;
  minLength?: number;
  maxLength?: number;
}

export interface DiscoveredRoute {
  path: string;
  sourceFile: string;
  component?: string;
  hasAuthGuard: boolean;
  apiCalls: Array<{ method: string; url: string }>;
  fields: DiscoveredFormField[];
  testIds: string[];
  changed: boolean;
  changedFiles: string[];
}

export interface DiscoveredEndpoint {
  method: string;
  path: string;
  sourceFile: string;
  requiresAuth: boolean;
  framework: 'dotnet' | 'node';
}

export interface AppInventory {
  schemaVersion: '1.0';
  generatedAt: string;
  repoPath: string;
  diffRef?: string;
  changedFiles: string[];
  routes: DiscoveredRoute[];
  endpoints: DiscoveredEndpoint[];
  limitations: string[];
}

const IGNORED_DIRS = new Set(['node_modules', 'dist', '.git', '.angular', 'bin', 'obj', 'coverage', '.rishvi-qa', 'qa-report']);

function walkFiles(root: string, exts: Set<string>, out: string[] = []): string[] {
  if (!fs.existsSync(root)) return out;
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, exts, out);
    } else if (exts.has(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

export function getGitChangedFiles(repoPath: string, diffRef?: string): string[] {
  try {
    const args = diffRef
      ? ['diff', '--name-only', diffRef]
      : ['status', '--porcelain'];
    const raw = execFileSync('git', ['-C', repoPath, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    });
    if (diffRef) {
      return raw
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
    }
    return raw
      .split('\n')
      .map((l) => l.slice(3).trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function extractFieldsFromSource(content: string): DiscoveredFormField[] {
  const fields: DiscoveredFormField[] = [];
  const seen = new Set<string>();
  const tagRe = /<(input|select|textarea)\b([^>]*)>/gi;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(content))) {
    const tag = (m[1] ?? 'input').toLowerCase();
    const attrs = m[2] ?? '';
    const type = /\btype\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1]?.toLowerCase() ?? (tag === 'input' ? 'text' : tag);
    if (type === 'hidden' || type === 'submit' || type === 'button') continue;
    const testId = /\bdata-testid\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    const id = /\bid\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    const name = /\bname\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1];
    const selector = testId
      ? `[data-testid=${testId}]`
      : id
        ? `#${id}`
        : name
          ? `${tag}[name="${name}"]`
          : '';
    if (!selector || seen.has(selector)) continue;
    seen.add(selector);

    const field: DiscoveredFormField = {
      name: testId ?? id ?? name ?? type,
      selector,
      type,
      required: /\brequired\b/i.test(attrs) || /Validators\.required/i.test(content),
      email: type === 'email' || /email/i.test(name ?? '') || /email/i.test(id ?? ''),
    };
    const minLen = /\bminlength\s*=\s*["']?(\d+)/i.exec(attrs)?.[1];
    const maxLen = /\bmaxlength\s*=\s*["']?(\d+)/i.exec(attrs)?.[1];
    if (minLen) field.minLength = Number(minLen);
    if (maxLen) field.maxLength = Number(maxLen);
    fields.push(field);
  }
  return fields;
}

function extractApiCalls(content: string): Array<{ method: string; url: string }> {
  const calls: Array<{ method: string; url: string }> = [];
  const seen = new Set<string>();
  const re = /http\s*\.\s*(get|post|put|patch|delete)\s*(?:<[\s\S]{0,200}?>)?\s*\(\s*[`'"]([^`'"]+)[`'"]/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content))) {
    const method = (m[1] ?? 'GET').toUpperCase();
    const rawUrl = (m[2] ?? '').split('?')[0]!.replace(/\$\{[^}]+\}/g, ':param');
    if (!rawUrl) continue;
    const key = `${method} ${rawUrl}`;
    if (seen.has(key)) continue;
    seen.add(key);
    calls.push({ method, url: rawUrl });
  }
  return calls;
}

function extractTestIds(content: string): string[] {
  const ids = new Set<string>();
  const re = /\bdata-testid\s*=\s*["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content))) {
    if (m[1]) ids.add(m[1]);
  }
  return [...ids];
}

function extractComponentSnippet(allSource: Map<string, string>, componentName: string): { file: string; content: string } | undefined {
  const classRe = new RegExp(`export\\s+class\\s+${componentName}\\b`);
  for (const [file, content] of allSource) {
    if (!classRe.test(content)) continue;
    const idx = content.search(classRe);
    // Find nearest @Component decorator before class (handles multi-component files like pages.ts)
    const before = content.slice(0, idx);
    const decIdx = before.lastIndexOf('@Component(');
    const start = decIdx >= 0 ? decIdx : Math.max(0, idx - 1500);
    const nextDec = content.indexOf('@Component(', idx + 1);
    const end = nextDec >= 0 ? nextDec : content.length;
    let combined = content.slice(start, end);

    // Also include external templateUrl HTML if present
    const tplMatch = /\btemplateUrl\s*:\s*['"]([^'"]+)['"]/.exec(combined);
    if (tplMatch?.[1]) {
      const tplPath = path.resolve(path.dirname(file), tplMatch[1]);
      if (fs.existsSync(tplPath)) {
        combined += '\n' + fs.readFileSync(tplPath, 'utf8');
      }
    }
    return { file, content: combined };
  }
  return undefined;
}

function discoverDotnetEndpoints(repoPath: string, csFiles: string[]): DiscoveredEndpoint[] {
  const endpoints: DiscoveredEndpoint[] = [];
  const seen = new Set<string>();
  for (const file of csFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(repoPath, file);
    const ctrlRoute = /\[Route\(\s*"([^"]+)"\s*\)\]/i.exec(content)?.[1] ?? '';
    const ctrlAuth = /\[Authorize\b/i.test(content);
    const attrRe = /\[Http(Get|Post|Put|Patch|Delete)(?:\(\s*"([^"]*)"\s*\))?\]/gi;
    let m: RegExpExecArray | null;
    while ((m = attrRe.exec(content))) {
      const method = (m[1] ?? 'GET').toUpperCase();
      const sub = m[2] ?? '';
      const combined = `/${[ctrlRoute, sub].filter(Boolean).join('/')}`
        .replace(/\/+/g, '/')
        .replace(/\[controller\]/gi, path.basename(file, '.cs').replace(/Controller$/i, '').toLowerCase());
      const key = `${method} ${combined}`;
      if (seen.has(key)) continue;
      seen.add(key);
      endpoints.push({ method, path: combined, sourceFile: rel, requiresAuth: ctrlAuth, framework: 'dotnet' });
    }
    // Minimal API MapGet/MapPost
    const minRe = /\.Map(Get|Post|Put|Patch|Delete)\(\s*"([^"]+)"/gi;
    while ((m = minRe.exec(content))) {
      const method = (m[1] ?? 'GET').toUpperCase();
      const routePath = m[2] ?? '/';
      const key = `${method} ${routePath}`;
      if (seen.has(key)) continue;
      seen.add(key);
      endpoints.push({ method, path: routePath, sourceFile: rel, requiresAuth: /\.RequireAuthorization\(/i.test(content), framework: 'dotnet' });
    }
  }
  return endpoints;
}

function discoverNodeApiEndpoints(repoPath: string, tsJsFiles: string[]): DiscoveredEndpoint[] {
  const endpoints: DiscoveredEndpoint[] = [];
  const seen = new Set<string>();
  for (const file of tsJsFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(repoPath, file);
    // Match pathname === '/api/...' patterns (like our fixture mock server)
    const re = /pathname\s*===\s*['"](\/api\/[^'"]+)['"](?:[^;\n]{0,80}method\s*===\s*['"]([A-Z]+)['"])?/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(content))) {
      const p = m[1] ?? '';
      const method = (m[2] ?? 'GET').toUpperCase();
      const key = `${method} ${p}`;
      if (seen.has(key)) continue;
      seen.add(key);
      endpoints.push({ method, path: p, sourceFile: rel, requiresAuth: /auth|session|token/i.test(p), framework: 'node' });
    }
  }
  return endpoints;
}

export function discoverRepository(repoPath: string, options: { diffRef?: string; changedFiles?: string[] } = {}): AppInventory {
  const absRepo = path.resolve(repoPath);
  const changedFiles = options.changedFiles ?? getGitChangedFiles(absRepo, options.diffRef);
  const changedSet = new Set(changedFiles.map((f) => path.normalize(f)));

  const tsFiles = walkFiles(absRepo, new Set(['.ts', '.js', '.mjs']));
  const csFiles = walkFiles(absRepo, new Set(['.cs']));

  const tsContents = new Map<string, string>();
  for (const file of tsFiles) {
    try {
      tsContents.set(file, fs.readFileSync(file, 'utf8'));
    } catch {
      /* ignore unreadable */
    }
  }

  const routes: DiscoveredRoute[] = [];
  const seenRoutes = new Set<string>();
  const routeEntryRe = /\{\s*path\s*:\s*['"]([^'"]*)['"]([^}]+)\}/g;

  for (const [file, content] of tsContents) {
    if (!/\bRoutes\b|provideRouter|RouterModule/.test(content)) continue;
    const relRouteFile = path.relative(absRepo, file);
    let m: RegExpExecArray | null;
    while ((m = routeEntryRe.exec(content))) {
      const rawPath = m[1] ?? '';
      const body = m[2] ?? '';
      if (rawPath === '**' || /redirectTo\s*:/.test(body)) continue;
      const routePath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
      if (seenRoutes.has(routePath)) continue;
      seenRoutes.add(routePath);

      const component = /\bcomponent\s*:\s*([A-Za-z0-9_]+)/.exec(body)?.[1];
      const hasAuthGuard = /canActivate\s*:/i.test(body) || /auth|account|admin|settings|dashboard/i.test(routePath);

      const compInfo = component ? extractComponentSnippet(tsContents, component) : undefined;
      const relCompFile = compInfo ? path.relative(absRepo, compInfo.file) : undefined;
      const hitFiles = [relRouteFile, ...(relCompFile ? [relCompFile] : [])].filter((f) =>
        changedSet.has(path.normalize(f)),
      );

      const route: DiscoveredRoute = {
        path: routePath,
        sourceFile: relRouteFile,
        hasAuthGuard,
        apiCalls: compInfo ? extractApiCalls(compInfo.content) : [],
        fields: compInfo ? extractFieldsFromSource(compInfo.content) : [],
        testIds: compInfo ? extractTestIds(compInfo.content) : [],
        changed: hitFiles.length > 0,
        changedFiles: [...new Set(hitFiles)],
      };
      if (component) route.component = component;
      routes.push(route);
    }
  }

  const endpoints = [
    ...discoverDotnetEndpoints(absRepo, csFiles),
    ...discoverNodeApiEndpoints(absRepo, tsFiles),
  ];

  const inv: AppInventory = {
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString(),
    repoPath: absRepo,
    changedFiles,
    routes,
    endpoints,
    limitations: [
      'Static analysis identifies likely routes, forms, and API calls; it does not prove runtime behavior.',
      'Dynamic lazy-loaded routes with computed expressions may require runtime discovery.',
    ],
  };
  if (options.diffRef) inv.diffRef = options.diffRef;
  return inv;
}
