// Runs every headless game check in turn (landings, sessions, the scripted missions) for a seed and
// prints a short summary of each, so one command answers "does the game still work".
//   node tools/all-checks.mjs [seed]
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const seed = process.argv[2] || '7';
let failed = false;

function run(name, keep) {
  const started = Date.now();
  const result = spawnSync(process.execPath, [join(here, name), seed], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const lines = (result.stdout + result.stderr).trim().split('\n');
  console.log(`== ${name} exit ${result.status} (${Math.round((Date.now() - started) / 1000)} s)`);
  for (const line of lines.filter(keep)) console.log('  ' + line);
  if (result.status !== 0) failed = true;
}

run('landing-check.mjs', (line) => /->|STRIP/.test(line));
run('session-check.mjs', (line) => /ok=false|broken|success|fail/i.test(line));
run('mission-check.mjs', (line) => /result|success|failed|crash/i.test(line));
process.exit(failed ? 1 : 0);
