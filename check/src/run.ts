/**
 * Runs the checks in cases/ against a running instance and writes out/results.json and one
 * screenshot per check under out/shots/.
 *
 *   npx tsx src/run.ts [--base http://127.0.0.1:18080] [--only COSGN00C] [--out out]
 *
 * Each check gets a fresh browser context (a fresh session). The sample data is reloaded before a
 * check whenever an earlier check changed a record, so every check starts from AWS's data.
 */
import { chromium, type Browser, type Page } from 'playwright';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compare } from './compare.js';
import type { Check, CheckResult, Step, StepResult, XrayExchange } from './model.js';
import { readScreen } from './screen.js';
import { Xray } from './xray.js';

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const base = (arg('--base') ?? 'http://127.0.0.1:18080').replace(/\/$/u, '');
const only = arg('--only');
const outDir = resolve(arg('--out') ?? 'out');
const casesDir = resolve(arg('--cases') ?? 'cases');
/** png (default) or jpeg: JPEG keeps a published run small. */
const shotFormat = arg('--shot-format') === 'jpeg' ? 'jpeg' : 'png';

async function loadChecks(): Promise<Check[]> {
  const files = (await readdir(casesDir)).filter((f) => f.endsWith('.ts')).sort();
  const checks: Check[] = [];
  for (const file of files) {
    const mod = (await import(pathToFileURL(join(casesDir, file)).href)) as { checks?: Check[] };
    if (!Array.isArray(mod.checks)) throw new Error(`${file} exports no "checks" array`);
    checks.push(...mod.checks);
  }
  const ids = new Set<string>();
  for (const c of checks) {
    if (ids.has(c.id)) throw new Error(`duplicate check id ${c.id}`);
    ids.add(c.id);
  }
  if (!only) return checks;
  const wanted = only.split(',').map((w) => w.trim()).filter(Boolean);
  return checks.filter((c) => wanted.some((w) => c.id.startsWith(w) || c.program === w));
}

class SetupError extends Error {}

async function press(page: Page, key: string): Promise<void> {
  const hasForm = await page.locator('form[data-screen]').count();
  if (!hasForm) throw new SetupError(`cannot press ${key}: the page is not a screen`);
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'load', timeout: 30_000 }),
    page.evaluate((k) => {
      const form = document.querySelector('form[data-screen]') as HTMLFormElement;
      let button = form.querySelector(`button[data-key="${k}"]`) as HTMLButtonElement | null;
      if (!button) {
        // A key the page offers no button for (Clear, PA1, PA2): send a request naming it.
        button = document.createElement('button');
        button.type = 'submit';
        button.name = 'key';
        button.value = k;
        button.hidden = true;
        form.appendChild(button);
      }
      button.click();
    }, key),
  ]);
}

async function perform(page: Page, step: Step): Promise<void> {
  if ('open' in step) {
    await page.goto(base + step.open, { waitUntil: 'load' });
  } else if ('signOn' in step) {
    await page.goto(`${base}/signon`, { waitUntil: 'load' });
    await page.locator('[name="USERID"]').fill(step.signOn.user);
    await page.locator('[name="PASSWD"]').fill(step.signOn.password);
    await press(page, 'ENTER');
    const screen = await readScreen(page);
    if (screen.program === 'COSGN00C') throw new SetupError(`sign-on as ${step.signOn.user} failed: ${screen.message.trim()}`);
  } else if ('type' in step) {
    for (const [name, value] of Object.entries(step.type)) {
      const field = page.locator(`input[name="${name}"]`);
      if ((await field.count()) === 0) throw new SetupError(`no field ${name} on ${page.url()}`);
      if (await field.evaluate((el) => (el as HTMLInputElement).readOnly)) throw new SetupError(`field ${name} is protected`);
      await field.fill(value);
    }
  } else if ('force' in step) {
    for (const [name, value] of Object.entries(step.force)) {
      const field = page.locator(`input[name="${name}"]`);
      if ((await field.count()) === 0) throw new SetupError(`no field ${name} on ${page.url()}`);
      await field.evaluate((el, v) => {
        const input = el as HTMLInputElement;
        input.removeAttribute('maxlength');
        input.readOnly = false;
        input.value = v;
      }, value);
    }
  } else if ('press' in step) {
    await press(page, step.press);
  }
}

function changedRecords(steps: StepResult[]): boolean {
  return steps.some((s) => s.exchanges.some((e) => e.requests.some((r) => ['WRITE', 'REWRITE', 'DELETE'].includes(r.op) && r.outcome === 'OK')));
}

async function runCheck(browser: Browser, xray: Xray, check: Check, startId: number): Promise<{ result: CheckResult; lastId: number }> {
  const started = Date.now();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const steps: StepResult[] = [];
  let lastId = startId;
  let result: CheckResult;
  try {
    for (const step of check.steps) {
      await perform(page, step);
      const screen = await readScreen(page);
      const exchanges: XrayExchange[] = await xray.after(lastId);
      if (exchanges.length > 0) lastId = Math.max(...exchanges.map((e) => e.id));
      steps.push({ step, screen, exchanges });
    }
    const last = steps.at(-1);
    if (!last) throw new SetupError('the check has no steps');
    const differences = compare(check.expect, last.screen, last.exchanges);
    const shot = `shots/${check.id}.${shotFormat === 'jpeg' ? 'jpg' : 'png'}`;
    await page.screenshot({ path: join(outDir, shot), fullPage: true, type: shotFormat, ...(shotFormat === 'jpeg' ? { quality: 72 } : {}) });
    result = { ...header(check), verdict: differences.length === 0 ? 'match' : 'differs', differences, steps, screenshot: shot, ms: Date.now() - started };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    result = { ...header(check), verdict: 'error', differences: [], error: message, steps, ms: Date.now() - started };
  } finally {
    await context.close();
  }
  return { result, lastId };
}

function header(check: Check) {
  return { id: check.id, program: check.program, title: check.title, rule: check.rule, source: check.source, note: check.note, expect: check.expect };
}

async function main(): Promise<void> {
  const checks = await loadChecks();
  await mkdir(join(outDir, 'shots'), { recursive: true });
  const xray = new Xray(base);
  const info = await xray.info();
  const browser = await chromium.launch();
  const results: CheckResult[] = [];
  let lastId = info.lastId;
  let dirty = true;
  for (const check of checks) {
    if (dirty) {
      if (!info.resetAllowed) throw new Error('this instance does not allow resets; start it with --carddemo.xray.allow-reset=true');
      lastId = Math.max(lastId, await xray.reset());
      dirty = false;
    }
    const run = await runCheck(browser, xray, check, lastId);
    lastId = run.lastId;
    dirty = changedRecords(run.result.steps) || run.result.verdict === 'error';
    results.push(run.result);
    const mark = run.result.verdict === 'match' ? 'ok  ' : run.result.verdict === 'differs' ? 'DIFF' : 'ERR ';
    const detail = run.result.verdict === 'error' ? ` ${run.result.error}` : run.result.differences.map((d) => ` [${d.what}: expected ${JSON.stringify(d.expected)}, saw ${JSON.stringify(d.observed)}]`).join('');
    console.log(`${mark} ${check.id} ${check.title}${detail}`);
  }
  await browser.close();
  const summary = {
    checks: results.length,
    match: results.filter((r) => r.verdict === 'match').length,
    differs: results.filter((r) => r.verdict === 'differs').length,
    error: results.filter((r) => r.verdict === 'error').length,
  };
  await writeFile(join(outDir, 'results.json'), JSON.stringify({ generatedAt: new Date().toISOString(), base, instance: info, summary, results }, null, 1));
  console.log(`\n${summary.match} of ${summary.checks} match, ${summary.differs} differ, ${summary.error} errors. Wrote ${join(outDir, 'results.json')}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
