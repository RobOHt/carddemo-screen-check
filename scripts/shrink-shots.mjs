// Turns the explorer's screenshots (site/public/data/shots) into WebP at 1000 pixels wide and
// points results.json at them, so a published run stays small. Needs the sharp package:
//
//   npm i --no-save sharp && node scripts/shrink-shots.mjs
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const sharp = require(process.env.SHARP_PATH ?? 'sharp');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const data = join(root, 'site', 'public', 'data');
const shots = join(data, 'shots');

let before = 0;
let after = 0;
for (const file of await readdir(shots)) {
  if (!/\.(png|jpe?g)$/u.test(file)) continue;
  const from = join(shots, file);
  const to = join(shots, file.replace(/\.(png|jpe?g)$/u, '.webp'));
  const input = await readFile(from);
  const output = await sharp(input).resize({ width: 1000, withoutEnlargement: true }).webp({ quality: 62 }).toBuffer();
  await writeFile(to, output);
  await rm(from);
  before += input.length;
  after += output.length;
}
const resultsPath = join(data, 'results.json');
const results = JSON.parse(await readFile(resultsPath, 'utf8'));
for (const r of results.results) {
  if (r.screenshot) r.screenshot = r.screenshot.replace(/\.(png|jpe?g)$/u, '.webp');
}
await writeFile(resultsPath, JSON.stringify(results));
console.log(`screenshots ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB`);
