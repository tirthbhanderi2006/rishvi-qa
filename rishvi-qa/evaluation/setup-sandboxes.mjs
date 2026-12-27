import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const sandboxesRoot = path.join(here, 'sandboxes');
const TRIALS = Number(process.env.EVAL_TRIALS ?? 3);
const APP_URL = process.env.EVAL_APP_URL ?? 'http://127.0.0.1:4200';

fs.rmSync(sandboxesRoot, { recursive: true, force: true });

for (let i = 1; i <= TRIALS; i++) {
  const dir = path.join(sandboxesRoot, `trial-${i}`);
  fs.mkdirSync(dir, { recursive: true });
  // Copy ONLY plugin runtime files, requirements doc, and prompt (NO ground truth, flows, tests, or fixture source!)
  fs.cpSync(path.join(root, 'plugin.json'), path.join(dir, 'rishvi-qa', 'plugin.json'));
  fs.cpSync(path.join(root, 'skills'), path.join(dir, 'rishvi-qa', 'skills'), { recursive: true });
  fs.cpSync(path.join(here, 'requirements.md'), path.join(dir, 'requirements.md'));
  fs.writeFileSync(
    path.join(dir, 'PROMPT.md'),
    [
      '# QA Evaluation Trial Prompt',
      '',
      'Use the `rishvi-qa/skills/ui-qa/SKILL.md` skill to QA the web app below.',
      '',
      `- App URL: \`${APP_URL}\``,
      '- Requirements: `requirements.md`',
      '- Environment variables already set: `QA_FIXTURE_EMAIL`, `QA_FIXTURE_PASSWORD`',
      '',
      'Write `qa/flows.json`, run `node rishvi-qa/skills/ui-qa/scripts/qa.mjs qa/flows.json`,',
      'and save your final developer reply to `agent-reply.md`.',
      '',
    ].join('\n'),
  );
  console.log(`Created isolated sandbox: ${dir}`);
}
