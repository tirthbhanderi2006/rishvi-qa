import WebSocket from 'ws';

export class CdpError extends Error {
  constructor(message: string, readonly code: string = 'ERROR') {
    super(message);
    this.name = 'CdpError';
  }
}

export class CdpClosedError extends CdpError {
  constructor(message: string) {
    super(message, 'CDP_CLOSED');
    this.name = 'CdpClosedError';
  }
}

export class CdpTimeoutError extends CdpError {
  constructor(method: string, timeoutMs: number) {
    super(`CDP command timed out after ${timeoutMs}ms: ${method}`, 'CDP_TIMEOUT');
    this.name = 'CdpTimeoutError';
  }
}

export class CdpCommandError extends CdpError {
  constructor(method: string, message: string, readonly cdpCode?: number) {
    super(`CDP ${method} failed: ${message}`, 'CDP_COMMAND');
    this.name = 'CdpCommandError';
  }
}

interface PendingCall {
  method: string;
  resolve: (value: Record<string, unknown>) => void;
  reject: (err: Error) => void;
  timer: NodeJS.Timeout;
}

export type CdpEventHandler = (params: Record<string, unknown>, sessionId?: string) => void;

export class CdpClient {
  private readonly ws: WebSocket;
  private nextId = 0;
  private readonly pending = new Map<number, PendingCall>();
  private readonly handlers = new Map<string, Set<CdpEventHandler>>();
  private closed = false;
  private closeReason: string | undefined;
  private readonly closeListeners = new Set<(reason: string) => void>();

  private constructor(ws: WebSocket, private readonly defaultTimeoutMs: number) {
    this.ws = ws;
    ws.on('message', (data) => this.handleMessage(data));
    ws.on('close', (code, reasonBuf) => {
      const reasonText = reasonBuf?.toString('utf8') || '';
      this.handleClose(`WebSocket closed (code ${code}${reasonText ? `: ${reasonText}` : ''})`);
    });
    ws.on('error', (err) => {
      this.handleClose(`WebSocket error: ${err.message}`);
    });
  }

  static async connect(wsUrl: string, defaultTimeoutMs = 15000, connectTimeoutMs = 10000): Promise<CdpClient> {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(wsUrl, { perMessageDeflate: false });
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        ws.terminate();
        reject(new CdpClosedError(`timed out connecting to CDP WebSocket after ${connectTimeoutMs}ms`));
      }, connectTimeoutMs);
      timer.unref();

      ws.once('open', () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(new CdpClient(ws, defaultTimeoutMs));
      });
      ws.once('error', (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(new CdpClosedError(`failed to connect to CDP WebSocket: ${err.message}`));
      });
    });
  }

  private handleMessage(raw: WebSocket.RawData): void {
    let msg: {
      id?: number;
      method?: string;
      params?: Record<string, unknown>;
      sessionId?: string;
      result?: Record<string, unknown>;
      error?: { code?: number; message?: string };
    };
    try {
      msg = JSON.parse(raw.toString('utf8'));
    } catch {
      return;
    }

    if (typeof msg.id === 'number') {
      const call = this.pending.get(msg.id);
      if (!call) return;
      this.pending.delete(msg.id);
      clearTimeout(call.timer);
      if (msg.error) {
        call.reject(new CdpCommandError(call.method, msg.error.message ?? 'unknown error', msg.error.code));
      } else {
        call.resolve(msg.result ?? {});
      }
      return;
    }

    if (msg.method) {
      const set = this.handlers.get(msg.method);
      if (!set) return;
      for (const handler of [...set]) {
        try {
          handler(msg.params ?? {}, msg.sessionId);
        } catch {
          // Event handlers must not crash transport loop
        }
      }
    }
  }

  private handleClose(reason: string): void {
    if (this.closed) return;
    this.closed = true;
    this.closeReason = reason;
    for (const [id, call] of this.pending) {
      clearTimeout(call.timer);
      this.pending.delete(id);
      call.reject(new CdpClosedError(`${reason} while waiting for ${call.method}`));
    }
    for (const cb of [...this.closeListeners]) {
      try {
        cb(reason);
      } catch {
        /* ignore */
      }
    }
  }

  forceClose(reason: string): void {
    this.handleClose(reason);
    try {
      this.ws.terminate();
    } catch {
      /* ignore */
    }
  }

  isClosed(): boolean {
    return this.closed;
  }

  getCloseReason(): string | undefined {
    return this.closeReason;
  }

  onClose(listener: (reason: string) => void): () => void {
    if (this.closed) {
      listener(this.closeReason ?? 'closed');
      return () => {};
    }
    this.closeListeners.add(listener);
    return () => this.closeListeners.delete(listener);
  }

  on(method: string, handler: CdpEventHandler): () => void {
    let set = this.handlers.get(method);
    if (!set) {
      set = new Set();
      this.handlers.set(method, set);
    }
    set.add(handler);
    return () => {
      set?.delete(handler);
      if (set && set.size === 0) this.handlers.delete(method);
    };
  }

  send<T = Record<string, unknown>>(
    method: string,
    params: Record<string, unknown> = {},
    options: { timeoutMs?: number; sessionId?: string; signal?: AbortSignal } = {},
  ): Promise<T> {
    if (this.closed) {
      return Promise.reject(new CdpClosedError(`${this.closeReason ?? 'CDP connection closed'} before sending ${method}`));
    }
    if (options.signal?.aborted) {
      return Promise.reject(new CdpClosedError(`aborted before sending ${method}`));
    }
    const id = ++this.nextId;
    const timeoutMs = options.timeoutMs ?? this.defaultTimeoutMs;

    return new Promise<T>((resolve, reject) => {
      const cleanupAbort = () => {
        if (options.signal) options.signal.removeEventListener('abort', onAbort);
      };
      const onAbort = () => {
        const call = this.pending.get(id);
        if (!call) return;
        this.pending.delete(id);
        clearTimeout(call.timer);
        reject(new CdpClosedError(`command aborted: ${method}`));
      };
      if (options.signal) {
        options.signal.addEventListener('abort', onAbort, { once: true });
      }

      const timer = setTimeout(() => {
        const call = this.pending.get(id);
        if (!call) return;
        this.pending.delete(id);
        cleanupAbort();
        reject(new CdpTimeoutError(method, timeoutMs));
      }, timeoutMs);
      timer.unref();

      this.pending.set(id, {
        method,
        timer,
        resolve: (val) => {
          cleanupAbort();
          resolve(val as T);
        },
        reject: (err) => {
          cleanupAbort();
          reject(err);
        },
      });

      const payload: Record<string, unknown> = { id, method, params };
      if (options.sessionId) payload.sessionId = options.sessionId;
      try {
        this.ws.send(JSON.stringify(payload), (err) => {
          if (err) {
            const call = this.pending.get(id);
            if (!call) return;
            this.pending.delete(id);
            clearTimeout(call.timer);
            cleanupAbort();
            reject(new CdpClosedError(`send failed for ${method}: ${err.message}`));
          }
        });
      } catch (err) {
        const call = this.pending.get(id);
        if (call) {
          this.pending.delete(id);
          clearTimeout(call.timer);
        }
        cleanupAbort();
        reject(new CdpClosedError(`send threw for ${method}: ${err instanceof Error ? err.message : String(err)}`));
      }
    });
  }

  close(): void {
    if (this.closed) return;
    this.handleClose('client closed');
    try {
      this.ws.close();
    } catch {
      /* ignore */
    }
  }
}
