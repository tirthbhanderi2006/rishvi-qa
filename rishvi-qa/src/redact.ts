export const REDACTED = '[REDACTED]';

const SENSITIVE_PARAM_NAMES = new Set([
  'token',
  'access_token',
  'id_token',
  'refresh_token',
  'code',
  'password',
  'passwd',
  'pwd',
  'secret',
  'client_secret',
  'key',
  'api_key',
  'apikey',
  'auth',
  'authorization',
  'session',
  'sessionid',
  'sid',
  'jwt',
]);

const HEADER_VALUE_RE = /\b(authorization|proxy-authorization|cookie|set-cookie|x-auth-token|x-api-key)\s*:\s*([^\r\n]+)/gi;
const BEARER_RE = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{6,}/gi;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export class Redactor {
  private readonly secrets = new Set<string>();

  registerSecret(value: string | undefined): void {
    if (!value) return;
    const trimmed = value.trim();
    // Avoid redacting empty or single-character strings that corrupt normal output
    if (trimmed.length < 3) return;
    this.secrets.add(trimmed);
  }

  registerEnvSecrets(envValues: Iterable<string>): void {
    for (const v of envValues) {
      this.registerSecret(v);
    }
  }

  redactUrl(rawUrl: string): string {
    if (!rawUrl) return rawUrl;
    try {
      const u = new URL(rawUrl);
      let changed = false;
      for (const [k, v] of u.searchParams.entries()) {
        if (SENSITIVE_PARAM_NAMES.has(k.toLowerCase())) {
          if (v !== REDACTED) {
            u.searchParams.set(k, REDACTED);
            changed = true;
          }
        } else {
          const r = this.redactText(v);
          if (r !== v) {
            u.searchParams.set(k, r);
            changed = true;
          }
        }
      }
      if (u.password) {
        u.password = REDACTED;
        changed = true;
      }
      const out = changed ? u.toString() : rawUrl;
      return this.redactText(out);
    } catch {
      return this.redactText(rawUrl);
    }
  }

  redactText(input: string): string {
    if (!input) return input;
    let out = input;

    // Redact registered secrets longest-first so substrings do not leave fragments behind
    const sorted = [...this.secrets].sort((a, b) => b.length - a.length);
    for (const secret of sorted) {
      out = out.replaceAll(secret, REDACTED);
      const encoded = encodeURIComponent(secret);
      if (encoded !== secret) {
        out = out.replaceAll(encoded, REDACTED);
      }
    }

    // Redact sensitive URL query params embedded inside arbitrary strings/messages
    out = out.replace(/([?&])([a-zA-Z0-9_-]+)=([^&#\s"'<>]+)/g, (match, sep: string, key: string, val: string) => {
      if (SENSITIVE_PARAM_NAMES.has(key.toLowerCase())) {
        if (val === REDACTED || val === encodeURIComponent(REDACTED)) return match;
        return `${sep}${key}=${REDACTED}`;
      }
      return match;
    });

    // Redact authorization / cookie header strings
    out = out.replace(HEADER_VALUE_RE, (_match, name: string) => `${name}: ${REDACTED}`);
    out = out.replace(BEARER_RE, (_match, scheme: string) => `${scheme} ${REDACTED}`);

    return out;
  }

  redactJson<T>(value: T): T {
    if (typeof value === 'string') {
      return this.redactText(value) as T;
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.redactJson(item)) as T;
    }
    if (value && typeof value === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) {
        if (typeof v === 'string' && SENSITIVE_PARAM_NAMES.has(k.toLowerCase())) {
          out[k] = REDACTED;
        } else {
          out[k] = this.redactJson(v);
        }
      }
      return out as T;
    }
    return value;
  }

  // Helper for tests to verify a regex-safe secret check
  containsAnySecret(text: string): boolean {
    for (const secret of this.secrets) {
      const re = new RegExp(escapeRegExp(secret));
      if (re.test(text)) return true;
      const encoded = encodeURIComponent(secret);
      if (encoded !== secret && text.includes(encoded)) return true;
    }
    return false;
  }
}
