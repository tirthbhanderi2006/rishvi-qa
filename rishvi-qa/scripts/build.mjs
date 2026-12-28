import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outFile = path.join(root, 'skills', 'ui-qa', 'scripts', 'qa.mjs');

fs.mkdirSync(path.dirname(outFile), { recursive: true });

await esbuild.build({
  entryPoints: [path.join(root, 'src', 'cli.ts')],
  outfile: outFile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: false,
  minify: false,
  external: ['bufferutil', 'utf-8-validate'],
  banner: {
    js: [
      '#!/usr/bin/env node',
      'import { createRequire as __rishviCreateRequire } from "node:module";',
      'const require = __rishviCreateRequire(import.meta.url);',
    ].join('\n'),
  },
  logLevel: 'info',
});

// Ensure executable bit
fs.chmodSync(outFile, 0o755);

// Also build modular dist/lib for unit tests to import directly without touching CLI entrypoint
const libOutDir = path.join(root, 'dist', 'src');
fs.mkdirSync(libOutDir, { recursive: true });
await esbuild.build({
  entryPoints: [
    'cli.ts',
    'spec.ts',
    'policy.ts',
    'redact.ts',
    'settle.ts',
    'report.ts',
    'html-report.ts',
    'intelligence.ts',
    'planner.ts',
    'autonomous.ts',
    'browser-adapters.ts',
    'logger.ts',
    'engines.ts',
    'defects.ts',
    'learning.ts',
    'orchestrator.ts',
    'cdp.ts',
    'browser.ts',
    'session.ts',
    'runner.ts',
  ].map((f) => path.join(root, 'src', f)),
  outdir: libOutDir,
  bundle: false,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  sourcemap: true,
  logLevel: 'info',
});

console.log(`Built bundle: ${outFile}`);
