import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FORBIDDEN = ['playwright', 'puppeteer', 'selenium'];

describe('Repository constraints', () => {
  it('contains no Playwright, Puppeteer, or Selenium in package.json or src/', () => {
    const pkg = fs.readFileSync(path.join(root, 'package.json'), 'utf8').toLowerCase();
    for (const term of FORBIDDEN) {
      assert.equal(pkg.includes(term), false, `forbidden dependency reference "${term}" in package.json`);
    }

    const srcDir = path.join(root, 'src');
    for (const entry of fs.readdirSync(srcDir)) {
      if (!entry.endsWith('.ts')) continue;
      const content = fs.readFileSync(path.join(srcDir, entry), 'utf8').toLowerCase();
      for (const term of FORBIDDEN) {
        assert.equal(content.includes(term), false, `forbidden reference "${term}" in src/${entry}`);
      }
    }
  });

  it('ships a self-contained executable bundle with no local src/dist imports', () => {
    const bundlePath = path.join(root, 'skills', 'ui-qa', 'scripts', 'qa.mjs');
    assert.ok(fs.existsSync(bundlePath), 'bundle must exist');
    const content = fs.readFileSync(bundlePath, 'utf8');
    assert.ok(content.startsWith('#!/usr/bin/env node'), 'bundle must have node shebang');
    assert.equal(content.includes("from './"), false, 'bundle must be self-contained');
    assert.equal(content.includes('from "playwright'), false);
    assert.equal(content.includes('from "puppeteer'), false);
    assert.equal(content.includes('from "selenium'), false);
  });
});
