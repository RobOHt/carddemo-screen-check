import type { Expectation, FileEffect, ScreenState, XrayExchange, XrayRequest } from './types';

/** One thing the notes say, what the page did, and whether the two agree. Same rules as check/src/compare.ts. */
export interface Row {
  label: string;
  expected: string;
  observed: string;
  ok: boolean;
}

const CHANGES = new Set(['WRITE', 'REWRITE', 'DELETE']);

const trimEnd = (v: string) => v.replace(/\s+$/u, '');
const show = (v: string | null | undefined) => (v === null || v === undefined ? '(none)' : v === '' ? '(empty)' : v);
const list = (v: string[]) => (v.length === 0 ? '(none)' : v.join(', '));

function sameSet(a: string[], b: string[]): boolean {
  const x = [...new Set(a)].sort();
  const y = [...new Set(b)].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

function matches(r: XrayRequest, e: FileEffect): boolean {
  if (r.op !== e.op || r.cluster !== e.cluster) return false;
  if (e.outcome !== undefined && r.outcome !== e.outcome) return false;
  if (e.key !== undefined && trimEnd(r.key ?? r.firstKey ?? '') !== trimEnd(e.key)) return false;
  if (e.recordIncludes !== undefined && !(r.record ?? '').includes(e.recordIncludes)) return false;
  return true;
}

function effectText(e: FileEffect): string {
  return [e.op, e.cluster, e.key !== undefined ? `key ${e.key}` : '', e.outcome ? `-> ${e.outcome}` : '', e.recordIncludes ? `record has "${e.recordIncludes}"` : '']
    .filter(Boolean)
    .join(' ');
}

export function rows(expect: Expectation, screen: ScreenState, exchanges: XrayExchange[]): Row[] {
  const out: Row[] = [];
  const push = (label: string, expected: string, observed: string, ok: boolean) => out.push({ label, expected, observed, ok });
  if (expect.plainText !== undefined) {
    const seen = screen.isScreen ? `a screen (${screen.program ?? '?'})` : (screen.plainText ?? '').trim();
    push('Plain text', expect.plainText.trim(), seen, !screen.isScreen && seen === expect.plainText.trim());
  }
  if (expect.program !== undefined) push('Screen', expect.program, show(screen.program), screen.program === expect.program);
  if (expect.path !== undefined) push('Address', expect.path, screen.path, screen.path === expect.path);
  if (expect.message !== undefined) push('Message', show(expect.message.trim()), show(screen.message.trim()), screen.message.trim() === expect.message.trim());
  if (expect.messageKind !== undefined) push('Message kind', expect.messageKind, show(screen.messageKind), screen.messageKind === expect.messageKind);
  if (expect.cursor !== undefined) push('Cursor', show(expect.cursor), show(screen.cursor ?? ''), (screen.cursor ?? '') === expect.cursor);
  for (const [name, value] of Object.entries(expect.fields ?? {})) {
    const seen = screen.fields[name];
    push(`Field ${name}`, show(trimEnd(value)), seen === undefined ? '(not on the page)' : show(trimEnd(seen)), seen !== undefined && trimEnd(seen) === trimEnd(value));
  }
  if (expect.errors !== undefined) push('Fields in error', list(expect.errors), list(screen.errors), sameSet(expect.errors, screen.errors));
  for (const name of expect.protected ?? []) push(`${name} protected`, 'yes', screen.protectedFields.includes(name) ? 'yes' : 'no', screen.protectedFields.includes(name));
  for (const name of expect.unprotected ?? []) {
    const open = screen.inputFields.includes(name) && !screen.protectedFields.includes(name);
    push(`${name} open for input`, 'yes', open ? 'yes' : 'no', open);
  }
  if (expect.keys !== undefined) push('Keys offered', list(expect.keys), list(screen.keys), sameSet(expect.keys, screen.keys));
  for (const t of expect.textIncludes ?? []) push('Text shown', t, screen.text.includes(t) ? t : '(absent)', screen.text.includes(t));
  for (const t of expect.textExcludes ?? []) push('Text not shown', t, screen.text.includes(t) ? '(present)' : '(absent)', !screen.text.includes(t));
  const requests = exchanges.flatMap((e) => e.requests);
  for (const e of expect.files ?? []) {
    const hit = requests.find((r) => matches(r, e));
    push('Record store', effectText(e), hit ? effectText({ op: hit.op, cluster: hit.cluster, key: hit.key ?? hit.firstKey, outcome: hit.outcome }) : '(no such request)', hit !== undefined);
  }
  if (expect.writesNothing) {
    const changes = requests.filter((r) => CHANGES.has(r.op) && r.outcome === 'OK');
    push('Records changed', 'none', changes.length === 0 ? 'none' : changes.map((r) => `${r.op} ${r.cluster} ${r.key ?? ''}`).join('; '), changes.length === 0);
  }
  return out;
}
