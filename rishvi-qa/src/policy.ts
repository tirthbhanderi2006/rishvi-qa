import dns from 'node:dns/promises';
import net from 'node:net';

export class PolicyBlockedError extends Error {
  readonly code = 'BLOCKED' as const;
  constructor(message: string) {
    super(message);
    this.name = 'PolicyBlockedError';
  }
}

export interface PolicyDecision {
  allowed: boolean;
  url: string;
  origin: string;
  hostname: string;
  reason?: string;
}

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function isLinkLocalOrMetadataIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) {
    const parts = ip.split('.').map(Number);
    const a = parts[0] ?? 0;
    const b = parts[1] ?? 0;
    // 0.0.0.0/8, 169.254.0.0/16 (cloud metadata), 224.0.0.0/4 (multicast)
    if (a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a >= 224 && a <= 239) return true;
    return false;
  }
  if (family === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::' || lower.startsWith('fe80:') || lower.startsWith('ff')) return true;
    if (lower.startsWith('::ffff:')) {
      return isLinkLocalOrMetadataIp(lower.slice(7));
    }
    return false;
  }
  return false;
}

export class UrlPolicy {
  private readonly allowedHosts: Set<string>;
  private readonly allowedOrigins: Set<string>;

  constructor(allowedHosts: string[] = []) {
    this.allowedHosts = new Set(['localhost', '127.0.0.1', '::1']);
    this.allowedOrigins = new Set();
    for (const raw of allowedHosts) {
      const h = raw.trim().toLowerCase();
      if (!h) continue;
      if (h.startsWith('http://') || h.startsWith('https://')) {
        const u = new URL(h);
        this.allowedOrigins.add(u.origin.toLowerCase());
        this.allowedHosts.add(u.hostname.toLowerCase());
      } else {
        this.allowedHosts.add(h.replace(/^\[|\]$/g, ''));
      }
    }
  }

  isOriginAllowed(origin: string): boolean {
    try {
      const u = new URL(origin);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
      if (this.allowedOrigins.has(u.origin.toLowerCase())) return true;
      return this.allowedHosts.has(u.hostname.toLowerCase().replace(/^\[|\]$/g, ''));
    } catch {
      return false;
    }
  }

  checkUrl(rawUrl: string, baseUrl?: string): PolicyDecision {
    let url: URL;
    try {
      url = baseUrl ? new URL(rawUrl, baseUrl) : new URL(rawUrl);
    } catch {
      return {
        allowed: false,
        url: rawUrl,
        origin: '',
        hostname: '',
        reason: `invalid URL: ${rawUrl}`,
      };
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return {
        allowed: false,
        url: url.href,
        origin: url.origin,
        hostname: url.hostname,
        reason: `protocol not allowed: ${url.protocol}`,
      };
    }

    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    if (!this.allowedHosts.has(host) && !this.allowedOrigins.has(url.origin.toLowerCase())) {
      return {
        allowed: false,
        url: url.href,
        origin: url.origin,
        hostname: host,
        reason: `host not allowed: ${host}`,
      };
    }

    if (net.isIP(host) && isLinkLocalOrMetadataIp(host)) {
      return {
        allowed: false,
        url: url.href,
        origin: url.origin,
        hostname: host,
        reason: `IP not allowed: ${host}`,
      };
    }

    return {
      allowed: true,
      url: url.href,
      origin: url.origin,
      hostname: host,
    };
  }

  resolve(rawUrl: string, baseUrl?: string): string {
    const d = this.checkUrl(rawUrl, baseUrl);
    if (!d.allowed) throw new PolicyBlockedError(d.reason ?? 'URL blocked by policy');
    return d.url;
  }

  async resolveWithDns(rawUrl: string, baseUrl?: string): Promise<string> {
    const d = this.checkUrl(rawUrl, baseUrl);
    if (!d.allowed) throw new PolicyBlockedError(d.reason ?? 'URL blocked by policy');

    const host = d.hostname;
    if (!LOOPBACK_HOSTS.has(host) && !net.isIP(host)) {
      let records: Array<{ address: string }>;
      try {
        records = await dns.lookup(host, { all: true });
      } catch (err) {
        throw new PolicyBlockedError(`DNS lookup failed for ${host}: ${err instanceof Error ? err.message : String(err)}`);
      }
      for (const rec of records) {
        if (isLinkLocalOrMetadataIp(rec.address)) {
          throw new PolicyBlockedError(`resolved IP not allowed for ${host}: ${rec.address}`);
        }
      }
    }
    return d.url;
  }
}

export interface PreflightOptions {
  timeoutMs?: number;
  maxRedirects?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Checks baseUrl reachability while validating EVERY redirect hop against UrlPolicy
 * BEFORE sending any request to that hop (zero hits to disallowed hosts).
 */
export async function preflightReachable(
  baseUrl: string,
  policy: UrlPolicy,
  options: PreflightOptions = {},
): Promise<string> {
  const timeoutMs = options.timeoutMs ?? 10000;
  const maxRedirects = options.maxRedirects ?? 5;
  const fetchFn = options.fetchImpl ?? globalThis.fetch;

  let current = await policy.resolveWithDns(baseUrl);
  for (let hop = 0; hop <= maxRedirects; hop++) {
    let res: Response;
    try {
      res = await fetchFn(current, {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      if (err instanceof PolicyBlockedError) throw err;
      throw new PolicyBlockedError(`app not reachable at ${current}: ${err instanceof Error ? err.message : String(err)}`);
    }

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        return current;
      }
      if (hop === maxRedirects) {
        throw new PolicyBlockedError(`too many redirects while reaching ${baseUrl}`);
      }
      // Validate next hop strictly BEFORE issuing any request to it
      current = await policy.resolveWithDns(location, current);
      continue;
    }

    return current;
  }
  return current;
}

/**
 * Exact path+query match when expectation starts with "/";
 * full URL equality (ignoring trailing slash normalization only when omitted) otherwise.
 */
export function matchExpectedUrl(actualHref: string, expected: string): boolean {
  let actual: URL;
  try {
    actual = new URL(actualHref);
  } catch {
    return false;
  }

  if (expected.startsWith('/')) {
    const exp = new URL(expected, actual.origin);
    return actual.pathname === exp.pathname && actual.search === exp.search;
  }

  try {
    const exp = new URL(expected);
    return actual.href === exp.href;
  } catch {
    return false;
  }
}
