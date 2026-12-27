import type { Redactor } from './redact.js';

const TRACKED_RESOURCE_TYPES = new Set(['XHR', 'Fetch']);

export interface TrackedRequest {
  requestId: string;
  url: string;
  method: string;
  type: string;
  startedAt: number;
}

export class SettleTracker {
  private readonly inflight = new Map<string, TrackedRequest>();
  private lastActivityAt: number;

  constructor(now = Date.now()) {
    this.lastActivityAt = now;
  }

  onRequestStart(requestId: string, url: string, method: string, type: string, now = Date.now()): void {
    if (!TRACKED_RESOURCE_TYPES.has(type)) return;
    if (url.startsWith('ws://') || url.startsWith('wss://')) return;
    this.inflight.set(requestId, { requestId, url, method, type, startedAt: now });
    this.lastActivityAt = now;
  }

  onResponseHeaders(requestId: string, mimeType: string | undefined, now = Date.now()): void {
    const req = this.inflight.get(requestId);
    if (!req) return;
    // Ignore long-lived EventSource / SSE streams
    if (mimeType && mimeType.toLowerCase().includes('text/event-stream')) {
      this.inflight.delete(requestId);
    }
    this.lastActivityAt = now;
  }

  onRequestEnd(requestId: string, now = Date.now()): void {
    if (this.inflight.delete(requestId)) {
      this.lastActivityAt = now;
    }
  }

  reset(now = Date.now()): void {
    this.inflight.clear();
    this.lastActivityAt = now;
  }

  getPendingCount(): number {
    return this.inflight.size;
  }

  getPendingUrls(redactor?: Redactor): string[] {
    const urls = [...this.inflight.values()].map((r) => `${r.method} ${r.url}`);
    return redactor ? urls.map((u) => redactor.redactUrl(u)) : urls;
  }

  isNetworkQuiet(quietWindowMs: number, now = Date.now()): boolean {
    return this.inflight.size === 0 && now - this.lastActivityAt >= quietWindowMs;
  }
}

export interface WaitForSettleOptions {
  timeoutMs: number;
  networkQuietMs?: number;
  domQuietMs?: number;
  pollIntervalMs?: number;
  redactor?: Redactor;
  checkDomReadyAndQuiet: (domQuietMs: number) => Promise<boolean>;
  signal?: AbortSignal;
}

export class SettleTimeoutError extends Error {
  constructor(message: string, readonly pendingUrls: string[]) {
    super(message);
    this.name = 'SettleTimeoutError';
  }
}

export async function waitForSettle(tracker: SettleTracker, opts: WaitForSettleOptions): Promise<void> {
  const networkQuietMs = opts.networkQuietMs ?? 250;
  const domQuietMs = opts.domQuietMs ?? 150;
  const pollMs = opts.pollIntervalMs ?? 50;
  const deadline = Date.now() + opts.timeoutMs;

  while (Date.now() < deadline) {
    if (opts.signal?.aborted) {
      throw new Error('cancelled while waiting for page to settle');
    }
    if (tracker.isNetworkQuiet(networkQuietMs)) {
      const domReady = await opts.checkDomReadyAndQuiet(domQuietMs);
      if (domReady && tracker.isNetworkQuiet(networkQuietMs)) {
        return;
      }
    }
    await new Promise((r) => setTimeout(r, pollMs));
  }

  const pending = tracker.getPendingUrls(opts.redactor);
  const detail = pending.length > 0 ? pending.join(', ') : 'DOM mutations or page load still active';
  throw new SettleTimeoutError(`page did not settle within ${opts.timeoutMs}ms (pending: ${detail})`, pending);
}
