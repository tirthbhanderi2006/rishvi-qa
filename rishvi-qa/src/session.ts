import fs from 'node:fs';
import path from 'node:path';
import type { UrlPolicy } from './policy.js';
import { validateSessionName } from './spec.js';

export interface CookieSnapshot {
  name: string;
  value: string;
  domain: string;
  path: string;
  secure?: boolean;
  httpOnly?: boolean;
  sameSite?: 'Strict' | 'Lax' | 'None';
  expires?: number;
  url?: string;
}

export interface OriginStorageSnapshot {
  localStorage: Record<string, string>;
  sessionStorage: Record<string, string>;
}

export interface SessionSnapshot {
  version: 1;
  savedAt: string;
  cookies: CookieSnapshot[];
  origins: Record<string, OriginStorageSnapshot>;
}

export class SessionLockError extends Error {
  readonly code = 'BLOCKED' as const;
  constructor(message: string) {
    super(message);
    this.name = 'SessionLockError';
  }
}

export function getSessionsDir(cwd = process.cwd()): string {
  return path.join(cwd, '.rishvi-qa', 'sessions');
}

export function getSessionFilePath(name: string, cwd = process.cwd()): string {
  validateSessionName(name);
  return path.join(getSessionsDir(cwd), `${name}.json`);
}

function getLockFilePath(name: string, cwd = process.cwd()): string {
  validateSessionName(name);
  return path.join(getSessionsDir(cwd), `${name}.lock`);
}

function isProcessAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === 'EPERM';
  }
}

export function acquireSessionLock(name: string, cwd = process.cwd(), staleMs = 5 * 60_000): () => void {
  const dir = getSessionsDir(cwd);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const lockPath = getLockFilePath(name, cwd);

  const tryCreate = (): number => {
    const fd = fs.openSync(lockPath, 'wx', 0o600);
    fs.writeFileSync(fd, JSON.stringify({ pid: process.pid, createdAt: Date.now() }), 'utf8');
    return fd;
  };

  let fd: number;
  try {
    fd = tryCreate();
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err;
    // Check if stale lock
    let stale = false;
    try {
      const data = JSON.parse(fs.readFileSync(lockPath, 'utf8')) as { pid?: number; createdAt?: number };
      const pid = Number(data.pid ?? 0);
      const createdAt = Number(data.createdAt ?? 0);
      stale = !isProcessAlive(pid) || Date.now() - createdAt > staleMs;
    } catch {
      // Corrupt/empty lock file: check mtime
      try {
        const stat = fs.statSync(lockPath);
        stale = Date.now() - stat.mtimeMs > 5000;
      } catch {
        stale = true;
      }
    }
    if (!stale) {
      throw new SessionLockError(`session "${name}" is already in use by another run`);
    }
    try {
      fs.unlinkSync(lockPath);
    } catch {
      /* race */
    }
    try {
      fd = tryCreate();
    } catch {
      throw new SessionLockError(`session "${name}" is already in use by another run`);
    }
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    try {
      fs.closeSync(fd);
    } catch {
      /* ignore */
    }
    try {
      fs.unlinkSync(lockPath);
    } catch {
      /* ignore */
    }
  };
}

export function cookieMatchesAllowlist(cookie: CookieSnapshot, policy: UrlPolicy): boolean {
  const cleanDomain = cookie.domain.replace(/^\./, '');
  const scheme = cookie.secure ? 'https' : 'http';
  const candidate = cookie.url ?? `${scheme}://${cleanDomain}${cookie.path || '/'}`;
  return policy.checkUrl(candidate).allowed;
}

export function filterSnapshotForPolicy(
  raw: { cookies: CookieSnapshot[]; origins: Record<string, OriginStorageSnapshot> },
  policy: UrlPolicy,
  nowSec = Date.now() / 1000,
): SessionSnapshot {
  const cookies = raw.cookies.filter((c) => {
    // Keep session cookies (expires === -1 or undefined) and unexpired cookies
    const unexpired = c.expires === undefined || c.expires === -1 || c.expires > nowSec;
    return unexpired && cookieMatchesAllowlist(c, policy);
  });

  const origins: Record<string, OriginStorageSnapshot> = {};
  for (const [origin, data] of Object.entries(raw.origins)) {
    if (policy.isOriginAllowed(origin)) {
      origins[origin] = {
        localStorage: { ...data.localStorage },
        sessionStorage: { ...data.sessionStorage },
      };
    }
  }

  return {
    version: 1,
    savedAt: new Date().toISOString(),
    cookies,
    origins,
  };
}

export function saveSessionSnapshot(name: string, snapshot: SessionSnapshot, cwd = process.cwd()): string {
  const dir = getSessionsDir(cwd);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  const filePath = getSessionFilePath(name, cwd);
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(snapshot, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 });
  fs.chmodSync(tmp, 0o600);
  fs.renameSync(tmp, filePath);
  fs.chmodSync(filePath, 0o600);
  return filePath;
}

export function loadSessionSnapshot(name: string, policy: UrlPolicy, cwd = process.cwd()): SessionSnapshot | null {
  const filePath = getSessionFilePath(name, cwd);
  if (!fs.existsSync(filePath)) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    throw new Error(`corrupt session snapshot "${name}": ${err instanceof Error ? err.message : String(err)}`);
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error(`invalid session snapshot "${name}"`);
  }
  const obj = parsed as Partial<SessionSnapshot>;
  if (obj.version !== 1 || !Array.isArray(obj.cookies) || !obj.origins || typeof obj.origins !== 'object') {
    throw new Error(`unsupported session snapshot format for "${name}"`);
  }
  return filterSnapshotForPolicy({ cookies: obj.cookies, origins: obj.origins }, policy);
}

/**
 * Generates an init script for Page.addScriptToEvaluateOnNewDocument that safely restores
 * localStorage and sessionStorage ONLY on matching allowlisted origins before app boot.
 */
export function buildStorageRestoreScript(snapshot: SessionSnapshot): string {
  const payload = JSON.stringify(snapshot.origins);
  return `(() => {
  try {
    const origins = ${payload};
    const data = origins[window.location.origin];
    if (!data) return;
    const key = '__rishvi_qa_restored__' + window.location.origin;
    if (window.sessionStorage.getItem(key) === '1') return;
    if (data.localStorage) {
      for (const [k, v] of Object.entries(data.localStorage)) {
        window.localStorage.setItem(k, String(v));
      }
    }
    if (data.sessionStorage) {
      for (const [k, v] of Object.entries(data.sessionStorage)) {
        window.sessionStorage.setItem(k, String(v));
      }
    }
    window.sessionStorage.setItem(key, '1');
  } catch (_e) {
    // Ignore storage access errors on opaque/restricted origins
  }
})();`;
}
