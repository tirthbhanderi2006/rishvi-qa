import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SettleTracker, waitForSettle, SettleTimeoutError } from '../../dist/src/settle.js';
import { Redactor } from '../../dist/src/redact.js';

describe('SettleTracker', () => {
  it('ignores WebSockets, EventSource, and non-XHR/Fetch requests', () => {
    const t = new SettleTracker(1000);
    t.onRequestStart('1', 'ws://localhost:4200/ws/ping', 'GET', 'WebSocket', 1000);
    t.onRequestStart('2', 'http://localhost:4200/assets/logo.png', 'GET', 'Image', 1000);
    t.onRequestStart('3', 'http://localhost:4200/events', 'GET', 'EventSource', 1000);
    assert.equal(t.getPendingCount(), 0);
    assert.equal(t.isNetworkQuiet(200, 1250), true);

    t.onRequestStart('4', 'http://localhost:4200/stream', 'GET', 'Fetch', 1300);
    assert.equal(t.getPendingCount(), 1);
    t.onResponseHeaders('4', 'text/event-stream; charset=utf-8', 1310);
    assert.equal(t.getPendingCount(), 0);
  });

  it('tracks chained XHR/Fetch requests and times out with redacted pending URLs', async () => {
    const t = new SettleTracker(1000);
    t.onRequestStart('a', 'http://localhost:4200/api/step1', 'GET', 'XHR', 1000);
    assert.equal(t.isNetworkQuiet(100, 1500), false);
    t.onRequestEnd('a', 1400);
    assert.equal(t.isNetworkQuiet(200, 1500), false);
    assert.equal(t.isNetworkQuiet(200, 1650), true);

    const r = new Redactor();
    r.registerSecret('tok-secret-99');
    t.onRequestStart('b', 'http://localhost:4200/api/never?token=tok-secret-99', 'GET', 'Fetch');
    await assert.rejects(
      () => waitForSettle(t, {
        timeoutMs: 120,
        networkQuietMs: 50,
        domQuietMs: 50,
        redactor: r,
        checkDomReadyAndQuiet: async () => true,
      }),
      (err) => {
        assert.ok(err instanceof SettleTimeoutError);
        assert.equal(err.message.includes('tok-secret-99'), false);
        assert.ok(err.message.includes('/api/never'));
        return true;
      },
    );
  });
});
