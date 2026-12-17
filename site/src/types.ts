// The shape of check/out/results.json, as the runner (check/src/model.ts) writes it.

export type Step =
  | { open: string }
  | { signOn: { user: string; password: string } }
  | { type: Record<string, string> }
  | { force: Record<string, string> }
  | { press: string };

export interface FileEffect {
  op: string;
  cluster: string;
  key?: string;
  outcome?: string;
  recordIncludes?: string;
}

export interface Expectation {
  program?: string;
  path?: string;
  message?: string;
  messageKind?: string;
  cursor?: string;
  fields?: Record<string, string>;
  errors?: string[];
  protected?: string[];
  unprotected?: string[];
  keys?: string[];
  textIncludes?: string[];
  textExcludes?: string[];
  plainText?: string;
  files?: FileEffect[];
  writesNothing?: boolean;
}

export interface ScreenState {
  path: string;
  title: string;
  isScreen: boolean;
  program: string | null;
  transaction: string | null;
  message: string;
  messageKind: string | null;
  cursor: string | null;
  fields: Record<string, string>;
  errors: string[];
  protectedFields: string[];
  inputFields: string[];
  keys: string[];
  otherKeys?: string[];
  text: string;
  plainText?: string | null;
}

export interface XrayRequest {
  op: string;
  cluster: string;
  file?: string;
  key?: string;
  outcome?: string;
  record?: string;
  before?: string;
  count?: number;
  firstKey?: string;
  lastKey?: string;
  end?: boolean;
}

export interface XrayExchange {
  id: number;
  at: string;
  ms: number;
  method: string;
  path: string;
  key?: string;
  fields?: Record<string, string>;
  status: number;
  location?: string;
  requests: XrayRequest[];
}

export interface StepResult {
  step: Step;
  screen: ScreenState;
  exchanges: XrayExchange[];
}

export interface Difference {
  what: string;
  expected: unknown;
  observed: unknown;
}

export type Verdict = 'match' | 'differs' | 'error';

export interface CheckResult {
  id: string;
  program: string;
  title: string;
  rule: string;
  source: string;
  note?: string;
  verdict: Verdict;
  differences: Difference[];
  error?: string;
  expect: Expectation;
  steps: StepResult[];
  screenshot?: string;
  ms: number;
}

export interface Results {
  generatedAt: string;
  base: string;
  instance: Record<string, unknown> & { upstream?: string };
  summary: { checks: number; match: number; differs: number; error: number };
  results: CheckResult[];
}
