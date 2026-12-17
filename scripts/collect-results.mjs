// Copies a run of the checks (check/out by default) into the explorer (site/public/data): the
// results, trimmed of the page text of steps before the last, and the screenshots.
//
//   node scripts/collect-results.mjs [check/out]
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const from = resolve(root, process.argv[2] ?? 'check/out');
const to = join(root, 'site', 'public', 'data');

const results = JSON.parse(await readFile(join(from, 'results.json'), 'utf8'));
for (const r of results.results) {
  r.steps.forEach((s, i) => {
    if (i < r.steps.length - 1) {
      // The explorer shows only the screen, message and x-ray of a step before the last.
      s.screen.text = '';
      s.screen.fields = {};
      s.screen.inputFields = [];
      s.screen.protectedFields = [];
      s.screen.keys = [];
      s.screen.otherKeys = [];
    }
  });
}
await rm(to, { recursive: true, force: true });
await mkdir(join(to, 'shots'), { recursive: true });
await writeFile(join(to, 'results.json'), JSON.stringify(results));
let shots = 0;
for (const file of await readdir(join(from, 'shots'))) {
  await copyFile(join(from, 'shots', file), join(to, 'shots', file));
  shots += 1;
}
console.log(`Copied ${results.results.length} results and ${shots} screenshots to ${to}`);
