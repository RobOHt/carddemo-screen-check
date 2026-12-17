/**
 * The vocabulary of a check. A check is one documented rule of one screen, taken from the
 * screen's notes in aws-carddemo-imogen (docs/programs/<PROGRAM>/README.md), turned into steps a
 * user takes and what the notes say the screen then shows and does.
 */

/** The keys a page can send: the function keys, Enter, and the three a browser does not have. */
export type Key =
  | 'ENTER'
  | 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'F6' | 'F7' | 'F8' | 'F9' | 'F10' | 'F11' | 'F12'
  | 'F13' | 'F14' | 'F15' | 'F16' | 'F17' | 'F18' | 'F19' | 'F20' | 'F21' | 'F22' | 'F23' | 'F24'
  | 'CLEAR' | 'PA1' | 'PA2';

export type Step =
  /** Opens an address, as a user typing it or following a link: an arrival at that screen. */
  | { open: string }
  /** Signs on through the sign-on screen and checks that it worked. */
  | { signOn: { user: string; password: string } }
  /** Types into fields by their screen names; each field is cleared first. Protected fields refuse. */
  | { type: Record<string, string> }
  /**
   * Sets field values the way a hand-written request could, ignoring protection and length: for
   * the rules about what a browser can send and a terminal cannot. The field must be on the page.
   */
  | { force: Record<string, string> }
  /** Presses a key: the page's button for it, or a request naming it when the page has none. */
  | { press: Key };

/** A record store request the last key press must (or must not) have made, seen through the x-ray. */
export interface FileEffect {
  op: 'READ' | 'WRITE' | 'REWRITE' | 'DELETE' | 'READ-NEXT' | 'READ-PREV' | 'START-BEGIN' | 'START-END';
  cluster: 'USRSEC' | 'ACCTDAT' | 'CARDDAT' | 'CCXREF' | 'CUSTDAT' | 'TRANSACT';
  /** The key, padded as stored; omit to accept any. */
  key?: string;
  outcome?: 'OK' | 'NOT-FOUND' | 'DUPLICATE' | 'END';
  /** Text the record written must contain (for WRITE and REWRITE). */
  recordIncludes?: string;
}

export interface Expectation {
  /** The program in the header (PGMNAME), e.g. COSGN00C. */
  program?: string;
  /** The address the browser ends on (path only, no query). */
  path?: string;
  /** The message line exactly as shown, trimmed; '' when the line must be empty. */
  message?: string;
  /** How the page marks the message (data-message-kind): error, success or info. */
  messageKind?: string;
  /** The field that has the cursor (the input carrying autofocus); '' for none. */
  cursor?: string;
  /** Field values after the last step, by screen name, trimmed of trailing spaces. */
  fields?: Record<string, string>;
  /** Fields the page marks in error (aria-invalid). Exactly these, when given. */
  errors?: string[];
  /** Fields that must be protected (readonly). */
  protected?: string[];
  /** Fields that must be open for input. */
  unprotected?: string[];
  /** The keys the page offers as buttons in its key line (not under "Other keys"), exactly these. */
  keys?: string[];
  /** Text the page must contain somewhere. */
  textIncludes?: string[];
  /** Text the page must not contain. */
  textExcludes?: string[];
  /** For a page with no screen (for example the sign-off text): its whole text, trimmed. */
  plainText?: string;
  /** Requests the last key press must have made of the record store. */
  files?: FileEffect[];
  /** When true, the last key press must have changed no record (no WRITE, REWRITE or DELETE). */
  writesNothing?: boolean;
}

export interface Check {
  /** Unique id, PROGRAM-NN, e.g. COSGN00C-03. */
  id: string;
  /** The screen the rule belongs to. */
  program: string;
  /** A short name for the rule, in plain words. */
  title: string;
  /** The rule as the notes state it, quoted. */
  rule: string;
  /** Where the rule is written: file and section, e.g. docs/programs/COSGN00C/README.md#fields-and-validation. */
  source: string;
  steps: Step[];
  expect: Expectation;
  /** Optional remark shown with the result, e.g. why the input was chosen. */
  note?: string;
}

/** A screen as the page shows it, read from its data-field elements. */
export interface ScreenState {
  path: string;
  title: string;
  /** False for a page that is not a screen (plain text). */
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
  /** Keys offered in the key line. */
  keys: string[];
  /** Keys offered under "Other keys". */
  otherKeys: string[];
  text: string;
  /** The text of a plain page (data-plain-text), null on a screen. */
  plainText: string | null;
}

/** One exchange as the x-ray reports it. */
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

export interface CheckResult {
  id: string;
  program: string;
  title: string;
  rule: string;
  source: string;
  note?: string;
  verdict: 'match' | 'differs' | 'error';
  differences: Difference[];
  error?: string;
  expect: Expectation;
  steps: StepResult[];
  screenshot?: string;
  ms: number;
}
