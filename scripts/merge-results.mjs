// Merges runs of the checks made in parts (one out directory per instance) into one, in the order
// of the check ids' screens as the explorer lists them, and copies the screenshots along.
//
//   node scripts/merge-results.mjs check/out check/out-1 check/out-2 ...
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const [target, ...parts] = process.argv.slice(2).map((p) => resolve(p));
if (!target || parts.length === 0) {
  console.error('usage: node scripts/merge-results.mjs <target out dir> <part out dir> ...');
  process.exit(1);
}
const runs = await Promise.all(parts.map(async (p) => JSON.parse(await readFile(join(p, 'results.json'), 'utf8'))));
const results = runs.flatMap((r) => r.results);
const ids = new Set();
for (const r of results) {
  if (ids.has(r.id)) throw new Error(`check ${r.id} appears in two parts`);
  ids.add(r.id);
}
results.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
const summary = {
  checks: results.length,
  match: results.filter((r) => r.verdict === 'match').length,
  differs: results.filter((r) => r.verdict === 'differs').length,
  error: results.filter((r) => r.verdict === 'error').length,
};
await mkdir(join(target, 'shots'), { recursive: true });
for (const p of parts) {
  for (const f of await readdir(join(p, 'shots'))) await copyFile(join(p, 'shots', f), join(target, 'shots', f));
}
const first = runs[0];
await writeFile(
  join(target, 'results.json'),
  JSON.stringify({ generatedAt: new Date().toISOString(), base: first.base, instance: first.instance, parts: runs.map((r) => r.base), summary, results }, null, 1),
);
console.log(`${summary.match} of ${summary.checks} match, ${summary.differs} differ, ${summary.error} errors (merged from ${parts.length} parts)`);
