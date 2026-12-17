import type { Step, Verdict } from './types';

const SECRET = new Set(['PASSWD']);

function assignments(fields: Record<string, string>): string {
  return Object.entries(fields)
    .map(([name, value]) => `${name} = ${SECRET.has(name) && value !== '' ? '*'.repeat(value.length) : JSON.stringify(value)}`)
    .join(', ');
}

/** A step as a reader would say it. */
export function describeStep(step: Step): string {
  if ('open' in step) return `Open ${step.open}`;
  if ('signOn' in step) return `Sign on as ${step.signOn.user}`;
  if ('type' in step) return `Type ${assignments(step.type)}`;
  if ('force' in step) return `Send ${assignments(step.force)} in a hand-written request`;
  return `Press ${step.press}`;
}

export function verdictLabel(verdict: Verdict): string {
  return verdict === 'match' ? 'Matches the notes' : verdict === 'differs' ? 'Differs from the notes' : 'Could not run';
}

export function shortVerdict(verdict: Verdict): string {
  return verdict === 'match' ? 'match' : verdict === 'differs' ? 'differs' : 'error';
}

/** Spaces made visible, so a padded key or field shows its length. */
export function visible(value: string): string {
  return value.replace(/ /gu, '·');
}

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
