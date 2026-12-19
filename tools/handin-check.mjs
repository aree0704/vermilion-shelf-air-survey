// Runs `MAKEFUN_OUTPUT_DIR=<dir> node main.ts` twice (into out/ and out-check/), checks both exit 0,
// and compares the sha256 of every file the two runs wrote, dossier.json included.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function listFiles(dir, prefix = '') {
  const files = [];
  for (const name of readdirSync(join(dir, prefix)).sort()) {
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(join(dir, rel)).isDirectory()) files.push(...listFiles(dir, rel));
    else files.push(rel);
  }
  return files;
}

function run(outName) {
  const out = join(root, outName);
  rmSync(out, { recursive: true, force: true });
  const result = spawnSync(process.execPath, ['main.ts'], { cwd: root, env: { ...process.env, MAKEFUN_OUTPUT_DIR: outName }, encoding: 'utf8' });
  if (result.stderr) process.stderr.write(result.stderr);
  const sums = new Map(listFiles(out).map((f) => [f, createHash('sha256').update(readFileSync(join(out, f))).digest('hex')]));
  return { status: result.status, sums };
}

const a = run('out');
const b = run('out-check');
console.log(`run 1 exit ${a.status}, ${a.sums.size} files; run 2 exit ${b.status}, ${b.sums.size} files`);
console.log(`dossier.json  ${a.sums.get('dossier.json')}\n              ${b.sums.get('dossier.json')}`);
let differ = 0;
for (const [file, sum] of a.sums) if (b.sums.get(file) !== sum) { differ += 1; console.log('DIFFERS: ' + file); }
if (a.sums.size !== b.sums.size) differ += 1;
const bytes = statSync(join(root, 'out', 'dossier.json')).size;
console.log(`dossier.json ${bytes} bytes; ${differ === 0 ? 'both runs identical' : differ + ' differences'}`);
rmSync(join(root, 'out-check'), { recursive: true, force: true });
process.exit(a.status === 0 && b.status === 0 && differ === 0 ? 0 : 1);
