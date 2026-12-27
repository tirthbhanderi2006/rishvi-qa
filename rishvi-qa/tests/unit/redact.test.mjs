import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Redactor, REDACTED } from '../../dist/src/redact.js';

describe('Redactor', () => {
  it('redacts registered env secrets across text, URLs, and nested JSON', () => {
    const r = new Redactor();
    r.registerSecret('SuperSecret!42');
    assert.equal(r.redactText('login failed for SuperSecret!42'), `login failed for ${REDACTED}`);
    assert.equal(
      r.redactUrl('http://localhost:4200/echo?msg=SuperSecret%2142&token=abc123&ok=1'),
      `http://localhost:4200/echo?msg=%5BREDACTED%5D&token=%5BREDACTED%5D&ok=1`,
    );
    const json = r.redactJson({
      message: 'Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig',
      nested: { error: 'Authorization: Bearer xyz987654', password: 'plain', note: 'SuperSecret!42' },
    });
    const text = JSON.stringify(json);
    assert.equal(r.containsAnySecret(text), false);
    assert.equal(text.includes('eyJhbGciOiJIUzI1NiJ9'), false);
    assert.equal(text.includes('xyz987654'), false);
    assert.equal(text.includes('plain'), false);
    assert.ok(text.includes(REDACTED));
  });

  it('redacts sensitive query params inside error strings', () => {
    const r = new Redactor();
    const out = r.redactText('Failed GET https://example.test/cb?code=oauth999&api_key=k_live_1&page=2');
    assert.equal(out.includes('oauth999'), false);
    assert.equal(out.includes('k_live_1'), false);
    assert.ok(out.includes('page=2'));
    assert.ok(out.includes(`code=${REDACTED}`));
  });
});
