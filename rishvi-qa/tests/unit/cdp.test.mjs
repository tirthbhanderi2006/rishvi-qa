import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { WebSocketServer } from 'ws';
import { CdpClient, CdpClosedError, CdpTimeoutError, CdpCommandError } from '../../dist/src/cdp.js';

describe('CdpClient transport (Bug #6)', () => {
  it('correlates out-of-order responses, dispatches events, rejects on close, and handles timeout', async () => {
    const wss = new WebSocketServer({ port: 0, host: '127.0.0.1' });
    await new Promise((r) => wss.once('listening', r));
    const port = wss.address().port;

    let serverSocket;
    wss.on('connection', (ws) => {
      serverSocket = ws;
      ws.on('message', (data) => {
        const msg = JSON.parse(data.toString());
        if (msg.method === 'Slow') {
          setTimeout(() => ws.send(JSON.stringify({ id: msg.id, result: { order: 1 } })), 80);
        } else if (msg.method === 'Fast') {
          ws.send(JSON.stringify({ id: msg.id, result: { order: 2 } }));
        } else if (msg.method === 'Fail') {
          ws.send(JSON.stringify({ id: msg.id, error: { code: -32000, message: 'boom' } }));
        } else if (msg.method === 'Emit') {
          ws.send(JSON.stringify({ method: 'Test.ping', params: { ok: true } }));
          ws.send(JSON.stringify({ id: msg.id, result: {} }));
        } else if (msg.method === 'Never') {
          // Intentionally ignore
        } else if (msg.method === 'Crash') {
          ws.terminate();
        }
      });
    });

    try {
      const client = await CdpClient.connect(`ws://127.0.0.1:${port}`, 1000);
      const events = [];
      client.on('Test.ping', (p) => events.push(p));

      const [r1, r2] = await Promise.all([client.send('Slow'), client.send('Fast')]);
      assert.equal(r1.order, 1);
      assert.equal(r2.order, 2);

      await client.send('Emit');
      assert.deepEqual(events, [{ ok: true }]);

      await assert.rejects(() => client.send('Fail'), CdpCommandError);
      await assert.rejects(() => client.send('Never', {}, { timeoutMs: 80 }), CdpTimeoutError);

      // Crash mid-command rejects immediately (no 15s hang!)
      const start = Date.now();
      await assert.rejects(() => client.send('Crash', {}, { timeoutMs: 5000 }), CdpClosedError);
      assert.ok(Date.now() - start < 1000);
      assert.equal(client.isClosed(), true);
      serverSocket?.close();
    } finally {
      await new Promise((r) => wss.close(r));
    }
  });
});
