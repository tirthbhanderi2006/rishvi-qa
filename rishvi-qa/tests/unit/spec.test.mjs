import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parseCliArgs, validateSpec, loadSpecFile, ConfigError } from '../../dist/src/spec.js';

describe('spec & CLI validation (Bugs #1, #2)', () => {
  it('parses flags before and after spec path', () => {
    const opts = parseCliArgs(['--allow', 'staging.example.com', '--out', 'custom-out', 'qa/flows.json', '--viewport', 'desktop', '--retries', '0']);
    assert.deepEqual(opts.allowHosts, ['staging.example.com']);
    assert.equal(opts.outDir, path.resolve('custom-out'));
    assert.equal(opts.specPath, path.resolve('qa/flows.json'));
    assert.deepEqual(opts.viewports, ['desktop']);
    assert.equal(opts.retries, 0);
  });

  it('rejects missing spec path, unknown flags, and missing flag values', () => {
    assert.throws(() => parseCliArgs([]), ConfigError);
    assert.throws(() => parseCliArgs(['--unknown', 'flows.json']), ConfigError);
    assert.throws(() => parseCliArgs(['flows.json', '--allow']), ConfigError);
    assert.throws(() => parseCliArgs(['--out', '--allow', 'flows.json']), ConfigError);
    assert.throws(() => parseCliArgs(['flows.json', '--viewport', 'tablet']), ConfigError);
    assert.throws(() => parseCliArgs(['flows.json', '--session', '../escape']), ConfigError);
  });

  it('rejects malformed JSON and missing spec file', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spec-test-'));
    try {
      assert.throws(() => loadSpecFile(path.join(dir, 'nope.json')), ConfigError);
      const bad = path.join(dir, 'bad.json');
      fs.writeFileSync(bad, '{ not valid json');
      assert.throws(() => loadSpecFile(bad), ConfigError);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rejects missing baseUrl, empty flows, unknown steps, multi-key steps, and flows without expect*', () => {
    assert.throws(() => validateSpec({ flows: [] }), ConfigError);
    assert.throws(() => validateSpec({ baseUrl: 'http://127.0.0.1:3000', flows: [] }), ConfigError);
    assert.throws(() => validateSpec({
      baseUrl: 'http://127.0.0.1:3000',
      flows: [{ name: 'No expect', steps: [{ goto: '/' }] }],
    }), ConfigError);
    assert.throws(() => validateSpec({
      baseUrl: 'http://127.0.0.1:3000',
      flows: [{ name: 'Bad step', steps: [{ hover: 'a' }, { expectText: 'ok' }] }],
    }), ConfigError);
    assert.throws(() => validateSpec({
      baseUrl: 'http://127.0.0.1:3000',
      flows: [{ name: 'Multi key', steps: [{ goto: '/', note: 'extra' }, { expectText: 'ok' }] }],
    }), ConfigError);
  });

  it('rejects non-string fill values (Bug #2)', () => {
    for (const badVal of [123, true, null, { x: 1 }]) {
      assert.throws(() => validateSpec({
        baseUrl: 'http://127.0.0.1:3000',
        flows: [{
          name: 'Bad fill',
          steps: [{ goto: '/' }, { fill: ['#x', badVal] }, { expectText: 'ok' }],
        }],
      }), ConfigError);
    }
  });

  it('defaults critical=true and rejects 5xx in expectedResponses', () => {
    const spec = validateSpec({
      baseUrl: 'http://127.0.0.1:3000',
      flows: [{
        name: 'Default critical',
        steps: [{ goto: '/' }, { expectText: 'ok' }],
      }],
    });
    assert.equal(spec.flows[0]?.critical, true);

    assert.throws(() => validateSpec({
      baseUrl: 'http://127.0.0.1:3000',
      flows: [{
        name: 'Try exclude 500',
        expectedResponses: [{ method: 'POST', url: '/api/export', status: 500 }],
        steps: [{ goto: '/' }, { expectText: 'ok' }],
      }],
    }), ConfigError);
  });

  it('accepts valid select by value and by label and $ENV fill', () => {
    const spec = validateSpec({
      baseUrl: 'http://127.0.0.1:3000',
      flows: [{
        name: 'Valid flow',
        critical: false,
        saveSession: 'admin-1',
        expectedResponses: [{ method: 'post', url: '/api/auth/login', status: 401 }],
        steps: [
          { goto: '/shipping' },
          { fill: ['#pw', '$ENV:QA_PASSWORD'] },
          { select: ['#country', 'IN'] },
          { select: ['#country', { label: 'India' }] },
          { press: 'Escape' },
          { expectUrl: '/shipping' },
        ],
      }],
    });
    assert.equal(spec.flows[0]?.critical, false);
    assert.equal(spec.flows[0]?.expectedResponses[0]?.method, 'POST');
    assert.equal(spec.flows[0]?.steps[2]?.kind, 'select');
  });
});
