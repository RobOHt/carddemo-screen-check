import type { Difference, Expectation, FileEffect, ScreenState, XrayExchange, XrayRequest } from './model.js';

const CHANGES = new Set(['WRITE', 'REWRITE', 'DELETE']);

function trimEnd(value: string): string {
  return value.replace(/\s+$/u, '');
}

function sameSet(a: string[], b: string[]): boolean {
  const x = [...new Set(a)].sort();
  const y = [...new Set(b)].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

/** Every record store request of the exchanges, in order. */
export function requestsOf(exchanges: XrayExchange[]): XrayRequest[] {
  return exchanges.flatMap((e) => e.requests);
}

function matchesEffect(request: XrayRequest, effect: FileEffect): boolean {
  if (request.op !== effect.op || request.cluster !== effect.cluster) return false;
  if (effect.outcome !== undefined && request.outcome !== effect.outcome) return false;
  if (effect.key !== undefined) {
    const key = request.key ?? request.firstKey ?? '';
    if (trimEnd(key) !== trimEnd(effect.key)) return false;
  }
  if (effect.recordIncludes !== undefined && !(request.record ?? '').includes(effect.recordIncludes)) return false;
  return true;
}

function describe(effect: FileEffect): string {
  const parts: string[] = [effect.op, effect.cluster];
  if (effect.key !== undefined) parts.push(`key ${JSON.stringify(effect.key)}`);
  if (effect.outcome !== undefined) parts.push(`-> ${effect.outcome}`);
  if (effect.recordIncludes !== undefined) parts.push(`record contains ${JSON.stringify(effect.recordIncludes)}`);
  return parts.join(' ');
}

/**
 * The ways the observed screen (and the record store requests of the last key press) differ from
 * what the notes say. An empty list means the rule holds.
 */
export function compare(expect: Expectation, screen: ScreenState, lastExchanges: XrayExchange[]): Difference[] {
  const out: Difference[] = [];
  const add = (what: string, expected: unknown, observed: unknown) => out.push({ what, expected, observed });

  if (expect.plainText !== undefined) {
    if (screen.isScreen) add('page', 'plain text, no screen', `screen ${screen.program ?? '?'}`);
    else if ((screen.plainText ?? '').trim() !== expect.plainText.trim()) add('plain text', expect.plainText.trim(), (screen.plainText ?? '').trim());
  }
  if (expect.program !== undefined && screen.program !== expect.program) add('program', expect.program, screen.program);
  if (expect.path !== undefined && screen.path !== expect.path) add('address', expect.path, screen.path);
  if (expect.message !== undefined && screen.message.trim() !== expect.message.trim()) {
    add('message', expect.message.trim(), screen.message.trim());
  }
  if (expect.messageKind !== undefined && screen.messageKind !== expect.messageKind) {
    add('message kind', expect.messageKind, screen.messageKind);
  }
  if (expect.cursor !== undefined && (screen.cursor ?? '') !== expect.cursor) add('cursor', expect.cursor, screen.cursor ?? '');
  for (const [name, value] of Object.entries(expect.fields ?? {})) {
    const seen = screen.fields[name];
    if (seen === undefined) add(`field ${name}`, value, '(not on the page)');
    else if (trimEnd(seen) !== trimEnd(value)) add(`field ${name}`, trimEnd(value), trimEnd(seen));
  }
  if (expect.errors !== undefined && !sameSet(expect.errors, screen.errors)) add('fields in error', expect.errors, screen.errors);
  for (const name of expect.protected ?? []) {
    if (!screen.protectedFields.includes(name)) add(`field ${name} protected`, true, screen.inputFields.includes(name) ? false : '(not an input)');
  }
  for (const name of expect.unprotected ?? []) {
    if (!screen.inputFields.includes(name) || screen.protectedFields.includes(name)) add(`field ${name} open for input`, true, false);
  }
  if (expect.keys !== undefined && !sameSet(expect.keys, screen.keys)) add('keys offered', expect.keys, screen.keys);
  for (const text of expect.textIncludes ?? []) {
    if (!screen.text.includes(text)) add('text on the page', text, '(absent)');
  }
  for (const text of expect.textExcludes ?? []) {
    if (screen.text.includes(text)) add('text not on the page', text, '(present)');
  }
  const requests = requestsOf(lastExchanges);
  for (const effect of expect.files ?? []) {
    if (!requests.some((r) => matchesEffect(r, effect))) {
      add('record store request', describe(effect), requests.map((r) => `${r.op} ${r.cluster} ${r.key ?? r.firstKey ?? ''} -> ${r.outcome ?? ''}`.trim()));
    }
  }
  if (expect.writesNothing) {
    const changes = requests.filter((r) => CHANGES.has(r.op) && r.outcome === 'OK');
    if (changes.length > 0) add('records changed', 'none', changes.map((r) => `${r.op} ${r.cluster} ${r.key ?? ''}`.trim()));
  }
  return out;
}
