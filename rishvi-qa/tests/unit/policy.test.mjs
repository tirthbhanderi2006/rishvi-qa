import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { UrlPolicy, PolicyBlockedError, preflightReachable, matchExpectedUrl } from '../../dist/src/policy.js';

describe('UrlPolicy & redirects (Bugs #4, #5, #9)', () => {
  it('allows loopback by default and rejects external/non-http schemes', () => {
    const p = new UrlPolicy();
    assert.equal(p.checkUrl('http://localhost:4200/login').allowed, true);
    assert.equal(p.checkUrl('http://127.0.0.1:4200/login').allowed, true);
    assert.equal(p.checkUrl('https://evil.example.com/').allowed, false);
    assert.equal(p.checkUrl('file:///etc/passwd').allowed, false);
    assert.equal(p.checkUrl('javascript:alert(1)').allowed, false);
    assert.equal(p.checkUrl('http://169.254.169.254/latest/meta-data/').allowed, false);
  });

  it('preflight blocks 302 redirect to disallowed host with ZERO hits to target (Bug #4)', async () => {
    let disallowedHits = 0;
    const disallowed = http.createServer((_req, res) => {
      disallowedHits++;
      res.writeHead(200);
      res.end('should never be reached');
    });
    await new Promise((r) => disallowed.listen(0, '127.0.0.1', r));
    const dPort = disallowed.address().port;

    const allowlisted = http.createServer((_req, res) => {
      // localhost redirects to 127.0.0.1? Use an explicitly disallowed origin policy below.
      res.writeHead(302, { location: `http://127.0.0.1:${dPort}/secret` });
      res.end();
    });
    await new Promise((r) => allowlisted.listen(0, '127.0.0.1', r));
    const aPort = allowlisted.address().port;

    try {
      // Only allow origin http://127.0.0.1:<aPort> by testing via custom host check with external fake host in Location
      const policy = new UrlPolicy(['localhost']);
      const extSrv = http.createServer((_req, res) => {
        res.writeHead(302, { location: `http://unapproved.invalid:${dPort}/secret` });
        res.end();
      });
      await new Promise((r) => extSrv.listen(0, '127.0.0.1', r));
      const ePort = extSrv.address().port;

      try {
        await assert.rejects(
          () => preflightReachable(`http://127.0.0.1:${ePort}/`, policy),
          PolicyBlockedError,
        );
        assert.equal(disallowedHits, 0);
      } finally {
        await new Promise((r) => extSrv.close(r));
      }

      // Also test redirect hops directly via mocked fetchImpl for exact port-isolated verification
      const fakeFetch = async (url) => {
        if (String(url).startsWith(`http://127.0.0.1:${aPort}`)) {
          return new Response(null, { status: 302, headers: { location: `http://evil.example.com/trap` } });
        }
        disallowedHits++;
        return new Response('ok', { status: 200 });
      };
      await assert.rejects(
        () => preflightReachable(`http://127.0.0.1:${aPort}/`, policy, { fetchImpl: fakeFetch }),
        PolicyBlockedError,
      );
      assert.equal(disallowedHits, 0);
    } finally {
      await new Promise((r) => allowlisted.close(r));
      await new Promise((r) => disallowed.close(r));
    }
  });

  it('matches exact path+query for expectUrl (Bug #9)', () => {
    assert.equal(matchExpectedUrl('http://localhost:4200/login', '/login'), true);
    assert.equal(matchExpectedUrl('http://localhost:4200/login-help?next=/login', '/login'), false);
    assert.equal(matchExpectedUrl('http://localhost:4200/account?mode=cookie', '/account?mode=cookie'), true);
    assert.equal(matchExpectedUrl('http://localhost:4200/account?mode=local', '/account?mode=cookie'), false);
    assert.equal(matchExpectedUrl('http://localhost:4200/login', 'http://localhost:4200/login'), true);
    assert.equal(matchExpectedUrl('http://localhost:4200/login?x=1', 'http://localhost:4200/login'), false);
  });
});
