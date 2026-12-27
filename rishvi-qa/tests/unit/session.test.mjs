import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { UrlPolicy } from '../../dist/src/policy.js';
import {
  acquireSessionLock,
  saveSessionSnapshot,
  loadSessionSnapshot,
  filterSnapshotForPolicy,
  buildStorageRestoreScript,
  SessionLockError,
} from '../../dist/src/session.js';

describe('Session snapshot & lock', () => {
  it('filters expired cookies and disallowed origins and writes 0600 snapshot', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sess-test-'));
    try {
      const policy = new UrlPolicy(['localhost']);
      const nowSec = Math.floor(Date.now() / 1000);
      const filtered = filterSnapshotForPolicy({
        cookies: [
          { name: 'sess', value: 'v1', domain: 'localhost', path: '/', expires: -1 },
          { name: 'future', value: 'v2', domain: 'localhost', path: '/', expires: nowSec + 3600 },
          { name: 'expired', value: 'v3', domain: 'localhost', path: '/', expires: nowSec - 3600 },
          { name: 'evil', value: 'v4', domain: 'evil.example.com', path: '/', expires: -1 },
        ],
        origins: {
          'http://localhost:4200': { localStorage: { jwt: 'abc' }, sessionStorage: { sid: 's1' } },
          'https://evil.example.com': { localStorage: { leak: 'no' }, sessionStorage: {} },
        },
      }, policy, nowSec);
      assert.deepEqual(filtered.cookies.map((c) => c.name), ['sess', 'future']);
      assert.deepEqual(Object.keys(filtered.origins), ['http://localhost:4200']);

      const filePath = saveSessionSnapshot('auth', filtered, dir);
      const mode = fs.statSync(filePath).mode & 0o777;
      assert.equal(mode, 0o600);

      const loaded = loadSessionSnapshot('auth', policy, dir);
      assert.equal(loaded?.cookies.length, 2);
      const script = buildStorageRestoreScript(loaded);
      assert.ok(script.includes('window.location.origin'));
      assert.ok(script.includes('http://localhost:4200'));
      assert.equal(script.includes('evil.example.com'), false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('prevents concurrent locks and recovers stale lock from dead PID', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lock-test-'));
    try {
      const release = acquireSessionLock('s1', dir);
      assert.throws(() => acquireSessionLock('s1', dir), SessionLockError);
      release();
      const release2 = acquireSessionLock('s1', dir);
      release2();

      // Simulate stale lock from dead PID
      const lockDir = path.join(dir, '.rishvi-qa', 'sessions');
      fs.mkdirSync(lockDir, { recursive: true });
      fs.writeFileSync(path.join(lockDir, 's1.lock'), JSON.stringify({ pid: 999999, createdAt: Date.now() }));
      const release3 = acquireSessionLock('s1', dir);
      release3();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
