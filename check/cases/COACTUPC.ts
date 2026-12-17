import type { Check, Expectation, FileEffect, Step } from '../src/model.js';

const SRC = 'docs/programs/COACTUPC/README.md';
const P = 'COACTUPC';
const URL = '/accounts/update';

const ACCESS = `${SRC}#url-and-access`;
const KEYS = `${SRC}#keys`;
const FIELDS = `${SRC}#fields-and-validation`;
const READS = `${SRC}#reads-and-writes`;
const DIFFS = `${SRC}#known-differences-from-the-original`;

const asUser: Step = { signOn: { user: 'USER0001', password: 'PASSWORD' } };
const asAdmin: Step = { signOn: { user: 'ADMIN001', password: 'PASSWORD' } };

const ASK_FOR_ACCOUNT = 'Enter or update id of account to update';
const VALIDATED = 'Changes validated.Press F5 to save';
const COMMITTED = 'Changes committed to database';
const NO_CHANGE = 'No change detected with respect to values fetched.';

/** The 42 fields of the account and its customer, in the order of the page. */
const DETAILS = [
  'ACSTTUS', 'OPNYEAR', 'OPNMON', 'OPNDAY', 'ACRDLIM', 'EXPYEAR', 'EXPMON', 'EXPDAY', 'ACSHLIM', 'RISYEAR', 'RISMON',
  'RISDAY', 'ACURBAL', 'ACRCYCR', 'AADDGRP', 'ACRCYDB', 'ACSTNUM', 'ACTSSN1', 'ACTSSN2', 'ACTSSN3', 'DOBYEAR', 'DOBMON',
  'DOBDAY', 'ACSTFCO', 'ACSFNAM', 'ACSMNAM', 'ACSLNAM', 'ACSADL1', 'ACSSTTE', 'ACSADL2', 'ACSZIPC', 'ACSCITY', 'ACSCTRY',
  'ACSPH1A', 'ACSPH1B', 'ACSPH1C', 'ACSGOVT', 'ACSPH2A', 'ACSPH2B', 'ACSPH2C', 'ACSEFTC', 'ACSPFLG',
];
const ALL = ['ACCTSID', ...DETAILS];
/** On a shown or refused account: the account number, customer id and country are closed, the other 40 open. */
const CLOSED_WHEN_SHOWN = ['ACCTSID', 'ACSTNUM', 'ACSCTRY'];
const OPEN_WHEN_SHOWN = DETAILS.filter((f) => !CLOSED_WHEN_SHOWN.includes(f));

const fetch = (account: string): Step[] => [{ open: URL }, { type: { ACCTSID: account } }, { press: 'ENTER' }];

/**
 * Account 10 and its customer pass every check but one: the customer is stored with state CT and
 * ZIP 44803, a pair the table refuses. Typing OH (OH44 is a pair) makes every field valid, so a
 * check that changes one more field sees only that field's rule.
 */
const BASE_NOTE = 'Account 10\'s customer is stored with state CT and ZIP 44803, a pair the table refuses; the state is typed as OH (a valid pair with 44803) so that only the field under test can be refused.';
const on10 = (typed: Record<string, string>, ...more: Step[]): Step[] => [
  ...fetch('00000000010'),
  { type: { ACSSTTE: 'OH', ...typed } },
  { press: 'ENTER' },
  ...more,
];

/** The reads of a lookup. The release serves the alternate index CXACAIX by browsing CCXREF. */
const lookupReads = (account: string, customer: string): FileEffect[] => [
  { op: 'READ-NEXT', cluster: 'CCXREF' },
  { op: 'READ', cluster: 'ACCTDAT', key: account, outcome: 'OK' },
  { op: 'READ', cluster: 'CUSTDAT', key: customer, outcome: 'OK' },
];
const XREF_NOTE =
  'The release reads the cross-reference by account (CXACAIX) by browsing CCXREF from its start (RecordFile.readByAlternateKey), so the x-ray shows START-BEGIN and READ-NEXT of CCXREF, not a keyed READ.';

const SAVE_10: FileEffect[] = [
  { op: 'REWRITE', cluster: 'ACCTDAT', key: '00000000010', outcome: 'OK' },
  { op: 'REWRITE', cluster: 'CUSTDAT', key: '000000010', outcome: 'OK' },
];

/** A change the checks refuse: the message, the field marked and holding the cursor, nothing written. */
function refused(field: string, message: string, extra: Expectation = {}): Expectation {
  return { program: P, message, messageKind: 'error', errors: [field], cursor: field, writesNothing: true, ...extra };
}

/** A change every check passes: all fields closed and the confirmation asked for. */
const ACCEPTED: Expectation = { program: P, message: '', fields: { INFOMSG: VALIDATED }, protected: ALL, writesNothing: true };

type Draft = Omit<Check, 'id' | 'program'>;

const drafts: Draft[] = [
  // ---------------------------------------------------------------- URL and access
  {
    title: 'Opened with nobody signed on, the first page asks for an account number',
    rule: '/accounts/update, for anyone: the program runs with nobody signed on and tests no user type. ... the first page asks for an account number (`Enter or update id of account to update`) ... The account number alone is open on the first page',
    source: ACCESS,
    steps: [{ open: URL }],
    expect: {
      program: P,
      path: URL,
      message: '',
      cursor: 'ACCTSID',
      fields: { ACCTSID: '', INFOMSG: ASK_FOR_ACCOUNT, TRNNAME: 'CAUP', CURDATE: '12/17/26' },
      unprotected: ['ACCTSID'],
      protected: DETAILS,
    },
  },
  {
    title: 'Option 2 of the main menu shows the first page',
    rule: 'It is reached from the main menu (COMEN01C), option 2, or by opening the address. Either way the first page asks for an account number (`Enter or update id of account to update`)',
    source: ACCESS,
    steps: [asUser, { type: { OPTION: '2' } }, { press: 'ENTER' }],
    expect: { program: P, path: URL, message: '', fields: { ACCTSID: '', INFOMSG: ASK_FOR_ACCOUNT }, unprotected: ['ACCTSID'], writesNothing: true },
  },
  {
    title: 'A signed-on administrator who opens the address gets the first page',
    rule: 'the program runs with nobody signed on and tests no user type. ... by opening the address. Either way the first page asks for an account number',
    source: ACCESS,
    steps: [asAdmin, { open: URL }],
    expect: { program: P, path: URL, message: '', fields: { ACCTSID: '', INFOMSG: ASK_FOR_ACCOUNT } },
  },
  {
    title: 'An account number carried by another screen is not looked up',
    rule: 'Either way the first page asks for an account number (`Enter or update id of account to update`); no number carried by another screen is looked up.',
    source: ACCESS,
    note: 'Account View shows account 2 and its F3 hands the number to the menu, which hands it on to option 2.',
    steps: [
      asUser,
      { type: { OPTION: '1' } },
      { press: 'ENTER' },
      { type: { ACCTSID: '00000000002' } },
      { press: 'ENTER' },
      { press: 'F3' },
      { type: { OPTION: '2' } },
      { press: 'ENTER' },
    ],
    expect: { program: P, path: URL, message: '', fields: { ACCTSID: '', ACSTNUM: '', ACSFNAM: '', INFOMSG: ASK_FOR_ACCOUNT }, writesNothing: true },
  },
  // ---------------------------------------------------------------- Keys
  {
    title: 'Enter on the first page looks the account up and shows it',
    rule: 'Enter (`Process`): On the first page, looks the account up and shows it.',
    source: KEYS,
    note: 'Account 2 belongs to customer 000000002, Enrico Rosenbaum.',
    steps: fetch('00000000002'),
    expect: { program: P, message: '', fields: { ACCTSID: '00000000002', ACSTNUM: '000000002', ACSFNAM: 'Enrico', ACSLNAM: 'Rosenbaum', ACSCTRY: 'USA' } },
  },
  {
    title: 'On a shown account 40 fields are open; account number, customer id and country are closed',
    rule: 'on a shown or refused account 40 fields are open and the account number, customer id and country are closed',
    source: FIELDS,
    steps: fetch('00000000002'),
    expect: { program: P, unprotected: OPEN_WHEN_SHOWN, protected: CLOSED_WHEN_SHOWN },
  },
  {
    title: 'A lookup reads the cross-reference, the account and the customer',
    rule: 'Reads the cross-reference CCXREF (CVACT03Y) through its alternate index CXACAIX by account, then the account in ACCTDAT (CVACT01Y) and the customer in CUSTDAT (CVCUS01Y).',
    source: READS,
    note: XREF_NOTE,
    steps: fetch('00000000002'),
    expect: { program: P, files: lookupReads('00000000002', '000000002'), writesNothing: true },
  },
  {
    title: 'A change that passes every check closes every field and asks for F5',
    rule: 'On a shown or refused account, compares what came back with what was fetched and checks every field; a change that passes is shown with every field closed and `Changes validated.Press F5 to save`.',
    source: KEYS,
    note: BASE_NOTE,
    steps: on10({}),
    expect: { ...ACCEPTED, cursor: '', fields: { INFOMSG: VALIDATED, ACSSTTE: 'OH' } },
  },
  {
    title: 'F5 on a validated change writes both records',
    rule: 'F5 (`Save`), F17: Only while a validated change waits: writes both records and answers `Changes committed to database`. ... F5 reads both records for update ... then rewrites the 300-byte account record and the 500-byte customer record ... After a save the message line is empty in both; the Java marks the empty line as a success',
    source: KEYS,
    note: BASE_NOTE,
    steps: on10({}, { press: 'F5' }),
    expect: {
      program: P,
      message: '',
      messageKind: 'success',
      fields: { INFOMSG: COMMITTED, ACSSTTE: 'OH' },
      protected: ALL,
      files: [
        { op: 'READ', cluster: 'ACCTDAT', key: '00000000010', outcome: 'OK' },
        { op: 'READ', cluster: 'CUSTDAT', key: '000000010', outcome: 'OK' },
        ...SAVE_10,
      ],
    },
  },
  {
    title: 'F17 saves a validated change as F5 does',
    rule: 'F5 (`Save`), F17: Only while a validated change waits: writes both records and answers `Changes committed to database`.',
    source: KEYS,
    note: BASE_NOTE,
    steps: on10({}, { press: 'F17' }),
    expect: { program: P, fields: { INFOMSG: COMMITTED }, files: SAVE_10 },
  },
  {
    title: 'F5 before the change is validated is Enter: it validates and writes nothing',
    rule: 'F5 (`Save`), F17: Only while a validated change waits ... In every other state it is Enter.',
    source: KEYS,
    note: BASE_NOTE,
    steps: [...fetch('00000000010'), { type: { ACSSTTE: 'OH' } }, { press: 'F5' }],
    expect: ACCEPTED,
  },
  {
    title: 'F12 reads the account again and drops what was typed',
    rule: 'F12 (`Cancel`), F24: Once an account was fetched: reads it again and shows it as on file; what was typed is dropped.',
    source: KEYS,
    note: XREF_NOTE,
    steps: [...fetch('00000000002'), { type: { ACSFNAM: 'Zed', ACSLNAM: 'Zulu' } }, { press: 'F12' }],
    expect: {
      program: P,
      message: '',
      fields: { ACCTSID: '00000000002', ACSFNAM: 'Enrico', ACSLNAM: 'Rosenbaum' },
      files: lookupReads('00000000002', '000000002'),
      writesNothing: true,
    },
  },
  {
    title: 'F24 on a validated change shows the account as on file again',
    rule: 'F12 (`Cancel`), F24: Once an account was fetched: reads it again and shows it as on file; what was typed is dropped.',
    source: KEYS,
    note: `${BASE_NOTE} F24 must bring back the stored CT.`,
    steps: on10({}, { press: 'F24' }),
    expect: {
      program: P,
      message: '',
      fields: { ACSSTTE: 'CT' },
      unprotected: OPEN_WHEN_SHOWN,
      files: lookupReads('00000000010', '000000010'),
      writesNothing: true,
    },
  },
  {
    title: 'F12 on the first page is Enter',
    rule: 'F12 (`Cancel`), F24: ... On the first page it is Enter.',
    source: KEYS,
    steps: [{ open: URL }, { type: { ACCTSID: '00000000002' } }, { press: 'F12' }],
    expect: { program: P, message: '', fields: { ACCTSID: '00000000002', ACSFNAM: 'Enrico' } },
  },
  {
    title: 'Another key is Enter: no invalid-key message',
    rule: 'Every other key: Enter. The screen has no invalid-key message.',
    source: KEYS,
    steps: [{ open: URL }, { type: { ACCTSID: '00000000002' } }, { press: 'F7' }],
    expect: { program: P, message: '', fields: { ACCTSID: '00000000002', ACSFNAM: 'Enrico' } },
  },
  {
    title: 'F3 leaves for the main menu before anything is read or checked',
    rule: 'F3 (`Exit`), F15: Transfers to the program that opened the screen, the main menu when none is named, before anything is read or checked.',
    source: KEYS,
    note: 'A value Enter would refuse is typed first; F3 leaves all the same. Nobody is signed on.',
    steps: [{ open: URL }, { type: { ACCTSID: 'garbage' } }, { press: 'F3' }],
    expect: { program: 'COMEN01C', path: '/menu', message: '', writesNothing: true },
  },
  {
    title: 'F15 leaves a shown account with typed changes without checking or saving them',
    rule: 'F3 (`Exit`), F15: Transfers to the program that opened the screen, the main menu when none is named, before anything is read or checked.',
    source: KEYS,
    steps: [...fetch('00000000010'), { type: { ACSSTTE: 'OH', ACSFNAM: 'Zed' } }, { press: 'F15' }],
    expect: { program: 'COMEN01C', path: '/menu', message: '', writesNothing: true },
  },
  {
    title: 'After F3 an administrator goes on as a regular user',
    rule: 'F3 (`Exit`), F15: ... The user goes on as a regular user.',
    source: KEYS,
    note: 'After F3 the administrator asks for the admin menu and is sent to the main menu, as a regular user is.',
    steps: [asAdmin, { open: URL }, { press: 'F3' }, { open: '/admin' }],
    expect: { program: 'COMEN01C', path: '/menu' },
  },
  {
    title: 'After a save, Enter shows the first page again',
    rule: 'After a save, or a save that failed, the next key of any kind but F3 shows the first page again.',
    source: KEYS,
    note: BASE_NOTE,
    steps: on10({}, { press: 'F5' }, { press: 'ENTER' }),
    expect: { program: P, message: '', fields: { ACCTSID: '', INFOMSG: ASK_FOR_ACCOUNT }, unprotected: ['ACCTSID'], writesNothing: true },
  },
  {
    title: 'After a save, F12 also shows the first page again',
    rule: 'After a save, or a save that failed, the next key of any kind but F3 shows the first page again.',
    source: KEYS,
    note: BASE_NOTE,
    steps: on10({}, { press: 'F5' }, { press: 'F12' }),
    expect: { program: P, message: '', fields: { ACCTSID: '', INFOMSG: ASK_FOR_ACCOUNT }, unprotected: ['ACCTSID'], writesNothing: true },
  },
  // ---------------------------------------------------------------- the account number
  {
    title: 'Enter on the first page with no account number',
    rule: 'Account number (11): Supplied. Message `No input received` ... every refused field is marked red, an empty one with `*`',
    source: FIELDS,
    steps: [{ open: URL }, { press: 'ENTER' }],
    expect: refused('ACCTSID', 'No input received', { fields: { ACCTSID: '*' } }),
  },
  {
    title: 'A short account number is refused',
    rule: 'Account number: Eleven digits, not all zero. Message `Account Number if supplied must be a 11 digit Non-Zero Number`',
    source: FIELDS,
    steps: [{ open: URL }, { type: { ACCTSID: '123' } }, { press: 'ENTER' }],
    expect: refused('ACCTSID', 'Account Number if supplied must be a 11 digit Non-Zero Number', { fields: { ACCTSID: '123' } }),
  },
  {
    title: 'Eleven zeros are refused',
    rule: 'Account number: Eleven digits, not all zero. Message `Account Number if supplied must be a 11 digit Non-Zero Number`',
    source: FIELDS,
    steps: [{ open: URL }, { type: { ACCTSID: '00000000000' } }, { press: 'ENTER' }],
    expect: refused('ACCTSID', 'Account Number if supplied must be a 11 digit Non-Zero Number'),
  },
  {
    title: 'An account without a card cross-reference is not found',
    rule: 'A record not found answers `Account:<number> not found in Cross ref file. ...`',
    source: READS,
    note: 'Account 00000000099 is not in the sample data. The notes give the message only up to "file."; the rest is not asserted.',
    steps: [{ open: URL }, { type: { ACCTSID: '00000000099' } }, { press: 'ENTER' }],
    expect: {
      program: P,
      messageKind: 'error',
      textIncludes: ['Account:00000000099 not found in Cross ref file.'],
      errors: ['ACCTSID'],
      fields: { ACSFNAM: '', ACSTNUM: '' },
      writesNothing: true,
    },
  },
  // ---------------------------------------------------------------- no change
  {
    title: 'Enter with nothing changed',
    rule: 'Enter with nothing changed answers `No change detected with respect to values fetched.`',
    source: FIELDS,
    steps: [...fetch('00000000002'), { press: 'ENTER' }],
    expect: { program: P, message: NO_CHANGE, messageKind: 'error', writesNothing: true },
  },
  {
    title: 'Letter case is no change',
    rule: 'Enter with nothing changed answers `No change detected with respect to values fetched.`; letter case, blanks around a text and another spelling of the same amount are no change.',
    source: FIELDS,
    note: 'Customer 000000002 is stored as Enrico Rosenbaum.',
    steps: [...fetch('00000000002'), { type: { ACSFNAM: 'ENRICO', ACSLNAM: 'rosenbaum' } }, { press: 'ENTER' }],
    expect: { program: P, message: NO_CHANGE, writesNothing: true },
  },
  {
    title: 'Blanks around a text are no change',
    rule: 'letter case, blanks around a text and another spelling of the same amount are no change.',
    source: FIELDS,
    steps: [...fetch('00000000002'), { type: { ACSFNAM: '  Enrico', ACSMNAM: ' April ' } }, { press: 'ENTER' }],
    expect: { program: P, message: NO_CHANGE, writesNothing: true },
  },
  {
    title: 'Another spelling of the same amount is no change',
    rule: 'letter case, blanks around a text and another spelling of the same amount are no change.',
    source: FIELDS,
    note: 'Account 2 is stored with credit limit 6,130.00 and balance +158.00.',
    steps: [...fetch('00000000002'), { type: { ACRDLIM: '$6,130', ACURBAL: '158.0' } }, { press: 'ENTER' }],
    expect: { program: P, message: NO_CHANGE, writesNothing: true },
  },
  // ---------------------------------------------------------------- status and primary card holder
  {
    title: 'Account Status emptied must be supplied',
    rule: '`Account Status` (1): Supplied, and not `0` ... `<name> must be supplied.` ... every refused field is marked red, an empty one with `*`, and the cursor goes to the first.',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSTTUS: '' }),
    expect: refused('ACSTTUS', 'Account Status must be supplied.', { fields: { ACSTTUS: '*' } }),
  },
  {
    title: 'An Account Status of 0 counts as not supplied',
    rule: '`Account Status`, later `Primary Card Holder` (1): Supplied, and not `0`; then `Y` or `N`, upper case. Message `<name> must be supplied.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSTTUS: '0' }),
    expect: refused('ACSTTUS', 'Account Status must be supplied.'),
  },
  {
    title: 'A lower-case n is not Y or N',
    rule: '`Account Status`: ... then `Y` or `N`, upper case. Message `<name> must be Y or N.` ... nothing else is padded, trimmed or upper-cased.',
    source: FIELDS,
    note: `${BASE_NOTE} n is a change from the stored Y, so the checks run.`,
    steps: on10({ ACSTTUS: 'n' }),
    expect: refused('ACSTTUS', 'Account Status must be Y or N.', { fields: { ACSTTUS: 'n' } }),
  },
  {
    title: 'Primary Card Holder must be Y or N',
    rule: '`Account Status`, later `Primary Card Holder` (1): ... `Y` or `N`, upper case. Message `<name> must be Y or N.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSPFLG: 'X' }),
    expect: refused('ACSPFLG', 'Primary Card Holder must be Y or N.'),
  },
  // ---------------------------------------------------------------- dates
  {
    title: 'An emptied open year must be supplied',
    rule: '`Open Date`, `Expiry Date`, `Reissue Date`, `Date of Birth` (year, month, day): Each part supplied. Message `<name> : Year must be supplied.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ OPNYEAR: '' }),
    expect: refused('OPNYEAR', 'Open Date : Year must be supplied.', { fields: { OPNYEAR: '*' } }),
  },
  {
    title: 'An emptied expiry month must be supplied',
    rule: 'The four dates (year, month, day): Each part supplied. Message `<name> : Year must be supplied.`, likewise `Month`, `Day`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ EXPMON: '' }),
    expect: refused('EXPMON', 'Expiry Date : Month must be supplied.', { fields: { EXPMON: '*' } }),
  },
  {
    title: 'An emptied reissue day must be supplied',
    rule: 'The four dates (year, month, day): Each part supplied. Message `<name> : Year must be supplied.`, likewise `Month`, `Day`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ RISDAY: '' }),
    expect: refused('RISDAY', 'Reissue Date : Day must be supplied.', { fields: { RISDAY: '*' } }),
  },
  {
    title: 'A year of letters is not a four-digit number',
    rule: 'The four dates: Year: four digits beginning `19` or `20`. Message `<name> must be 4 digit number.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ OPNYEAR: 'YYYY' }),
    expect: refused('OPNYEAR', 'Open Date must be 4 digit number.'),
  },
  {
    title: 'A year beginning 18 has no valid century',
    rule: 'The four dates: Year: four digits beginning `19` or `20`. Message `<name> : Century is not valid.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ EXPYEAR: '1899' }),
    expect: refused('EXPYEAR', 'Expiry Date : Century is not valid.'),
  },
  {
    title: 'Month 13 is refused',
    rule: 'The four dates: Month 1 to 12 ... Message `<name>: Month must be a number between 1 and 12.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ RISMON: '13' }),
    expect: refused('RISMON', 'Reissue Date: Month must be a number between 1 and 12.'),
  },
  {
    title: 'Day 32 is refused',
    rule: 'The four dates: ... day 1 to 31. Message `<name>:day must be a number between 1 and 31.`',
    source: FIELDS,
    note: `${BASE_NOTE} The date of birth is 1980-06-11.`,
    steps: on10({ DOBDAY: '32' }),
    expect: refused('DOBDAY', 'Date of Birth:day must be a number between 1 and 31.'),
  },
  {
    title: 'April has no 31st',
    rule: 'The four dates: The day exists in the month. Message `<name>:Cannot have 31 days in this month.`',
    source: FIELDS,
    note: `${BASE_NOTE} The notes do not say which of the parts are marked, so only the message is asserted.`,
    steps: on10({ OPNMON: '04', OPNDAY: '31' }),
    expect: { program: P, message: 'Open Date:Cannot have 31 days in this month.', messageKind: 'error', writesNothing: true },
  },
  {
    title: 'February has no 30th',
    rule: 'The four dates: The day exists in the month. Message `<name>:Cannot have 30 days in this month.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ EXPMON: '02', EXPDAY: '30' }),
    expect: { program: P, message: 'Expiry Date:Cannot have 30 days in this month.', messageKind: 'error', writesNothing: true },
  },
  {
    title: 'February 29 in a year that is not a leap year',
    rule: 'The four dates: The day exists in the month. Message `<name>:Not a leap year.Cannot have 29 days in this month.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ RISYEAR: '2023', RISMON: '02', RISDAY: '29' }),
    expect: { program: P, message: 'Reissue Date:Not a leap year.Cannot have 29 days in this month.', messageKind: 'error', writesNothing: true },
  },
  {
    title: 'February 29 of a leap year is accepted',
    rule: 'The four dates: The day exists in the month.',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ OPNYEAR: '2024', OPNMON: '02', OPNDAY: '29' }),
    expect: ACCEPTED,
  },
  {
    title: 'The dates are not compared with each other',
    rule: 'The four dates: The day exists in the month. The dates are not compared with each other.',
    source: FIELDS,
    note: `${BASE_NOTE} The account opens in 2030, after it expires (2023-01-27).`,
    steps: on10({ OPNYEAR: '2030', OPNMON: '01', OPNDAY: '01' }),
    expect: ACCEPTED,
  },
  {
    title: 'Short date and phone parts are zero-filled from the left',
    rule: 'Short date and phone parts are zero-filled from the left; nothing else is padded, trimmed or upper-cased.',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ OPNMON: '3', OPNDAY: '7', ACSPH1C: '42' }),
    expect: { ...ACCEPTED, fields: { INFOMSG: VALIDATED, OPNMON: '03', OPNDAY: '07', ACSPH1C: '0042' } },
  },
  {
    title: 'A plus sign in a month is no number',
    rule: 'A character that is no digit where a number is compared. What the original makes of `$`, `.`, `,`, `+` or `*` in such a place depends on how it was compiled. The Java takes them for no number and gives the field\'s message',
    source: DIFFS,
    note: BASE_NOTE,
    steps: on10({ OPNMON: '+3' }),
    expect: refused('OPNMON', 'Open Date: Month must be a number between 1 and 12.'),
  },
  {
    title: 'A date of birth after today is refused',
    rule: 'Date of birth: Before today. Message `Date of Birth:cannot be in the future`',
    source: FIELDS,
    note: `${BASE_NOTE} Today is 2026-12-17 (the instance\'s clock).`,
    steps: on10({ DOBYEAR: '2027', DOBMON: '01', DOBDAY: '15' }),
    expect: { program: P, message: 'Date of Birth:cannot be in the future', messageKind: 'error', writesNothing: true },
  },
  {
    title: 'A date of birth of today is not before today',
    rule: 'Date of birth: Before today. Message `Date of Birth:cannot be in the future`',
    source: FIELDS,
    note: `${BASE_NOTE} Today is 2026-12-17 (the instance\'s clock).`,
    steps: on10({ DOBYEAR: '2026', DOBMON: '12', DOBDAY: '17' }),
    expect: { program: P, message: 'Date of Birth:cannot be in the future', messageKind: 'error', writesNothing: true },
  },
  // ---------------------------------------------------------------- amounts
  {
    title: 'An emptied credit limit must be supplied',
    rule: '`Credit Limit`, `Cash Credit Limit`, `Current Balance`, `Current Cycle Credit Limit`, `Current Cycle Debit Limit` (15): Supplied ... Message `<name> must be supplied.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACRDLIM: '' }),
    expect: refused('ACRDLIM', 'Credit Limit must be supplied.', { fields: { ACRDLIM: '*' } }),
  },
  {
    title: 'A cash credit limit with a letter is not valid',
    rule: 'The amounts: ... a number: digits, one point, a sign before or behind, `CR` or `DB` behind, `$`, commas. Message `<name> is not valid`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSHLIM: '12a' }),
    expect: refused('ACSHLIM', 'Cash Credit Limit is not valid'),
  },
  {
    title: 'The fourth amount\'s name is cut to 25 characters in its message',
    rule: 'The amounts: ... `<name> is not valid`; the fourth name is cut to `Current Cycle Credit Limi`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACRCYCR: 'x' }),
    expect: refused('ACRCYCR', 'Current Cycle Credit Limi is not valid'),
  },
  {
    title: 'Amounts with a dollar sign, commas, a sign behind and CR are accepted',
    rule: 'The amounts: Supplied, and a number: digits, one point, a sign before or behind, `CR` or `DB` behind, `$`, commas.',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACURBAL: '$1,234.56', ACRCYCR: '20.00-', ACRCYDB: '75.10CR', ACSHLIM: '+4442' }),
    expect: ACCEPTED,
  },
  {
    title: 'Amounts have no range: a negative credit limit is accepted',
    rule: 'The amounts: ... No range.',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACRDLIM: '-500' }),
    expect: ACCEPTED,
  },
  {
    title: 'Decimals past the second and a tenth integer digit are dropped from what is written',
    rule: 'The amounts: ... Decimals past the second are dropped, and a tenth digit before the point. ... F5 then rewrites the 300-byte account record ... amounts as signed numbers',
    source: FIELDS,
    note: `${BASE_NOTE} 1234567890.129 is kept as 234567890.12. The record holds a signed number as the sample data do: twelve digits, the sign in the last one (B is +2).`,
    steps: on10({ ACRDLIM: '1234567890.129' }, { press: 'F5' }),
    expect: {
      program: P,
      fields: { INFOMSG: COMMITTED },
      files: [{ op: 'REWRITE', cluster: 'ACCTDAT', key: '00000000010', outcome: 'OK', recordIncludes: '02345678901B' }],
    },
  },
  // ---------------------------------------------------------------- social security number
  {
    title: 'An emptied first SSN part must be supplied',
    rule: 'SSN, parts of 3, 2 and 4: `SSN: First 3 chars`, ... Each supplied ... Message `<name> must be supplied.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACTSSN1: '' }),
    expect: refused('ACTSSN1', 'SSN: First 3 chars must be supplied.', { fields: { ACTSSN1: '*' } }),
  },
  {
    title: 'A first SSN part of letters is refused and the other two parts are not checked',
    rule: 'SSN: Each supplied, all digits, not zero ... The other two are checked only when the first is non-zero digits. Message `<name> must be all numeric.`',
    source: FIELDS,
    note: `${BASE_NOTE} The second part is also invalid, but must not be marked.`,
    steps: on10({ ACTSSN1: 'abc', ACTSSN2: 'xx' }),
    expect: refused('ACTSSN1', 'SSN: First 3 chars must be all numeric.'),
  },
  {
    title: 'A first SSN part of zeros is refused',
    rule: 'SSN: Each supplied, all digits, not zero ... Message `<name> must not be zero.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACTSSN1: '000' }),
    expect: refused('ACTSSN1', 'SSN: First 3 chars must not be zero.'),
  },
  {
    title: 'A first SSN part of 666 is refused',
    rule: 'SSN: ... the first not 666 or 900 to 999. Message `SSN: First 3 chars: should not be 000, 666, or between 900 and 999`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACTSSN1: '666' }),
    expect: refused('ACTSSN1', 'SSN: First 3 chars: should not be 000, 666, or between 900 and 999'),
  },
  {
    title: 'A first SSN part from 900 to 999 is refused',
    rule: 'SSN: ... the first not 666 or 900 to 999. Message `SSN: First 3 chars: should not be 000, 666, or between 900 and 999`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACTSSN1: '950' }),
    expect: refused('ACTSSN1', 'SSN: First 3 chars: should not be 000, 666, or between 900 and 999'),
  },
  {
    title: 'A second SSN part of zeros is refused',
    rule: 'SSN, parts of 3, 2 and 4: ... `SSN 4th & 5th chars` ...: Each supplied, all digits, not zero. Message `<name> must not be zero.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACTSSN2: '00' }),
    expect: refused('ACTSSN2', 'SSN 4th & 5th chars must not be zero.'),
  },
  {
    title: 'A third SSN part with letters is refused',
    rule: 'SSN, parts of 3, 2 and 4: ... `SSN Last 4 chars`: Each supplied, all digits, not zero. Message `<name> must be all numeric.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACTSSN3: '12ab' }),
    expect: refused('ACTSSN3', 'SSN Last 4 chars must be all numeric.'),
  },
  // ---------------------------------------------------------------- FICO score
  {
    title: 'A FICO score below 300 is refused',
    rule: '`FICO Score` (3): Supplied, digits, not zero; 300 to 850. Message `FICO Score: should be between 300 and 850`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSTFCO: '299' }),
    expect: refused('ACSTFCO', 'FICO Score: should be between 300 and 850'),
  },
  {
    title: 'A FICO score above 850 is refused',
    rule: '`FICO Score` (3): Supplied, digits, not zero; 300 to 850. Message `FICO Score: should be between 300 and 850`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSTFCO: '851' }),
    expect: refused('ACSTFCO', 'FICO Score: should be between 300 and 850'),
  },
  {
    title: 'A FICO score of zeros is refused as zero',
    rule: '`FICO Score` (3): Supplied, digits, not zero ... Messages as SSN (`<name> must not be zero.`)',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSTFCO: '000' }),
    expect: refused('ACSTFCO', 'FICO Score must not be zero.'),
  },
  // ---------------------------------------------------------------- names, address, state, zip
  {
    title: 'An emptied first name must be supplied',
    rule: '`First Name`, `Last Name` (25), `City` (50), `Country` (3): Supplied; letters and spaces only. Message `<name> must be supplied.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSFNAM: '' }),
    expect: refused('ACSFNAM', 'First Name must be supplied.', { fields: { ACSFNAM: '*' } }),
  },
  {
    title: 'A lone asterisk in the last name was not supplied',
    rule: 'A field that holds spaces or a lone `*` was not supplied. ... `Last Name`: Supplied ... Message `<name> must be supplied.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSLNAM: '*' }),
    expect: refused('ACSLNAM', 'Last Name must be supplied.', { fields: { ACSLNAM: '*' } }),
  },
  {
    title: 'A last name with a digit is refused',
    rule: '`First Name`, `Last Name` (25), `City` (50), `Country` (3): Supplied; letters and spaces only. Message `<name> can have alphabets only.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSLNAM: 'Mann2' }),
    expect: refused('ACSLNAM', 'Last Name can have alphabets only.'),
  },
  {
    title: 'A city with digits is refused',
    rule: '`First Name`, `Last Name` (25), `City` (50), `Country` (3): Supplied; letters and spaces only. Message `<name> can have alphabets only.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSCITY: '12 Main' }),
    expect: refused('ACSCITY', 'City can have alphabets only.'),
  },
  {
    title: 'A middle name with a mark is refused',
    rule: '`Middle Name` (25): Empty, or letters and spaces. Message `Middle Name can have alphabets only.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSMNAM: 'J.' }),
    expect: refused('ACSMNAM', 'Middle Name can have alphabets only.'),
  },
  {
    title: 'An empty middle name is accepted',
    rule: '`Middle Name` (25): Empty, or letters and spaces.',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSMNAM: '' }),
    expect: ACCEPTED,
  },
  {
    title: 'An address line of spaces was not supplied',
    rule: 'A field that holds spaces or a lone `*` was not supplied. ... `Address Line 1` (50): Supplied. Message `Address Line 1 must be supplied.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSADL1: '    ' }),
    expect: refused('ACSADL1', 'Address Line 1 must be supplied.', { fields: { ACSADL1: '*' } }),
  },
  {
    title: 'A state that is not in the table is refused',
    rule: '`State` (2): Supplied, letters, a code of the table of CSLKPCDY. Message `State: is not a valid state code`',
    source: FIELDS,
    steps: [...fetch('00000000010'), { type: { ACSSTTE: 'ZZ' } }, { press: 'ENTER' }],
    expect: refused('ACSSTTE', 'State: is not a valid state code'),
  },
  {
    title: 'A state in lower case is not a code of the table',
    rule: '`State` (2): Supplied, letters, a code of the table of CSLKPCDY. ... nothing else is padded, trimmed or upper-cased.',
    source: FIELDS,
    note: 'oh is a change from the stored CT; were it upper-cased it would pass.',
    steps: [...fetch('00000000010'), { type: { ACSSTTE: 'oh' } }, { press: 'ENTER' }],
    expect: refused('ACSSTTE', 'State: is not a valid state code'),
  },
  {
    title: 'A state with a digit can have letters only',
    rule: '`State` (2): Supplied, letters, a code of the table ... Messages as the names (`<name> can have alphabets only.`)',
    source: FIELDS,
    steps: [...fetch('00000000010'), { type: { ACSSTTE: 'O1' } }, { press: 'ENTER' }],
    expect: refused('ACSSTTE', 'State can have alphabets only.'),
  },
  {
    title: 'A zip of zeros is refused',
    rule: '`Zip` (5): Supplied, digits, not zero. Messages as SSN (`<name> must not be zero.`)',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSZIPC: '00000' }),
    expect: refused('ACSZIPC', 'Zip must not be zero.'),
  },
  {
    title: 'A state and zip that are no pair of the table are refused',
    rule: 'State with zip: Both in order: the state and the first two digits of the zip are a pair of the table. Message `Invalid zip code for state`',
    source: FIELDS,
    note: 'Account 10\'s customer is stored with CT and 44803, both valid alone but no pair; the first name is changed so the checks run.',
    steps: [...fetch('00000000010'), { type: { ACSFNAM: 'Maybelle' } }, { press: 'ENTER' }],
    expect: { program: P, message: 'Invalid zip code for state', messageKind: 'error', errors: ['ACSSTTE', 'ACSZIPC'], cursor: 'ACSSTTE', writesNothing: true },
  },
  // ---------------------------------------------------------------- phones, EFT, fields without rules
  {
    title: 'An area code outside the table is refused',
    rule: '`Phone Number 1`, `Phone Number 2` (3, 3, 4): ... the area code one of the table of CSLKPCDY. Message `<name>: Not valid North America general purpose area code`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSPH1A: '999' }),
    expect: refused('ACSPH1A', 'Phone Number 1: Not valid North America general purpose area code'),
  },
  {
    title: 'An area code of zeros is refused',
    rule: 'Phones: each supplied, digits and not zero ... Message `... cannot be zero`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSPH1A: '000' }),
    expect: refused('ACSPH1A', 'Phone Number 1: Area code cannot be zero'),
  },
  {
    title: 'An area code with letters is not a 3 digit number',
    rule: 'Phones: each supplied, digits and not zero ... Message `... must be A 3 digit number.`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSPH1A: 'ab' }),
    expect: refused('ACSPH1A', 'Phone Number 1: Area code must be A 3 digit number.'),
  },
  {
    title: 'An emptied prefix of a phone with other parts must be supplied',
    rule: '`Phone Number 1`, `Phone Number 2` (3, 3, 4): All parts empty, or each supplied ... Message `<name>: Area code must be supplied.` ...; likewise `Prefix code` and `Line number code`',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSPH2B: '' }),
    expect: refused('ACSPH2B', 'Phone Number 2: Prefix code must be supplied.', { fields: { ACSPH2B: '*' } }),
  },
  {
    title: 'A line number with a letter is not a 4 digit number',
    rule: 'Phones: ... likewise `Prefix code` and `Line number code` (`A 4 digit number`)',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSPH2C: 'x1' }),
    expect: refused('ACSPH2C', 'Phone Number 2: Line number code must be A 4 digit number.'),
  },
  {
    title: 'A phone number with all parts empty is accepted',
    rule: '`Phone Number 1`, `Phone Number 2` (3, 3, 4): All parts empty, or each supplied',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSPH2A: '', ACSPH2B: '', ACSPH2C: '' }),
    expect: ACCEPTED,
  },
  {
    title: 'An EFT account id of zeros is refused',
    rule: '`EFT Account Id` (10): Supplied, ten digits, not zero. Messages as SSN (`<name> must not be zero.`)',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSEFTC: '0000000000' }),
    expect: refused('ACSEFTC', 'EFT Account Id must not be zero.'),
  },
  {
    title: 'A short EFT account id is not all numeric',
    rule: '`EFT Account Id` (10): Supplied, ten digits, not zero. Messages as SSN (`<name> must be all numeric.`) ... nothing else is padded',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSEFTC: '12345' }),
    expect: refused('ACSEFTC', 'EFT Account Id must be all numeric.'),
  },
  {
    title: 'The second address line, government id and account group have no rule',
    rule: 'Second address line, government id, account group: None.',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ ACSADL2: '#12-B / rear', ACSGOVT: 'X-1/2 ??', AADDGRP: '@@!' }),
    expect: ACCEPTED,
  },
  // ---------------------------------------------------------------- order, marks, correction
  {
    title: 'The first rule broken gives the message; every refused field is marked and the cursor goes to the first',
    rule: 'Otherwise every rule runs ... The first rule broken gives the message, every refused field is marked red, an empty one with `*`, and the cursor goes to the first.',
    source: FIELDS,
    note: `${BASE_NOTE} The FICO score is checked before the last name.`,
    steps: on10({ ACSLNAM: '', ACSTFCO: '999' }),
    expect: {
      program: P,
      message: 'FICO Score: should be between 300 and 850',
      errors: ['ACSTFCO', 'ACSLNAM'],
      cursor: 'ACSTFCO',
      fields: { ACSLNAM: '*', ACSTFCO: '999' },
      writesNothing: true,
    },
  },
  {
    title: 'Each date is followed by an amount: the credit limit is checked before the expiry date',
    rule: 'Otherwise every rule runs: status, then open date, expiry date and reissue date each followed by an amount, the other amounts, SSN, date of birth, and the rest as listed. The first rule broken gives the message',
    source: FIELDS,
    note: BASE_NOTE,
    steps: on10({ EXPYEAR: '', ACRDLIM: 'x' }),
    expect: {
      program: P,
      message: 'Credit Limit is not valid',
      errors: ['ACRDLIM', 'EXPYEAR'],
      cursor: 'ACRDLIM',
      fields: { EXPYEAR: '*' },
      writesNothing: true,
    },
  },
  {
    title: 'A refused change, corrected, is validated',
    rule: 'Enter (`Process`): ... On a shown or refused account, compares what came back with what was fetched and checks every field; a change that passes is shown with every field closed and `Changes validated.Press F5 to save`.',
    source: KEYS,
    note: BASE_NOTE,
    steps: on10({ ACSTFCO: '299' }, { type: { ACSTFCO: '700' } }, { press: 'ENTER' }),
    expect: { ...ACCEPTED, fields: { INFOMSG: VALIDATED, ACSTFCO: '700' } },
  },
  // ---------------------------------------------------------------- what is written
  {
    title: 'Dates are written as YYYY-MM-DD and phones as (aaa)bbb-cccc',
    rule: 'F5 then rewrites the 300-byte account record and the 500-byte customer record with every field of the screen, changed or not: amounts as signed numbers, dates as `YYYY-MM-DD`, phones as `(aaa)bbb-cccc`',
    source: READS,
    note: BASE_NOTE,
    steps: on10({ OPNYEAR: '2016', OPNMON: '2', OPNDAY: '29', ACSPH1A: '212', ACSPH1B: '555', ACSPH1C: '199' }, { press: 'F5' }),
    expect: {
      program: P,
      fields: { INFOMSG: COMMITTED },
      files: [
        { op: 'REWRITE', cluster: 'ACCTDAT', key: '00000000010', outcome: 'OK', recordIncludes: '2016-02-29' },
        { op: 'REWRITE', cluster: 'CUSTDAT', key: '000000010', outcome: 'OK', recordIncludes: '(212)555-0199' },
      ],
    },
  },
  {
    title: 'The group is written where the file\'s layout has ACCT-ADDR-ZIP',
    rule: 'The program\'s account layout has no zip, so the group is written where the file\'s layout has `ACCT-ADDR-ZIP`.',
    source: READS,
    note: `${BASE_NOTE} In the file's layout ACCT-ADDR-ZIP follows the current cycle debit (00000000000{ for zero), and the group follows the zip.`,
    steps: on10({ AADDGRP: 'GRP0000001' }, { press: 'F5' }),
    expect: {
      program: P,
      fields: { INFOMSG: COMMITTED },
      files: [{ op: 'REWRITE', cluster: 'ACCTDAT', key: '00000000010', outcome: 'OK', recordIncludes: '00000000000{GRP0000001' }],
    },
  },
  {
    title: 'An empty field is written as NUL characters',
    rule: 'F5 then rewrites ... with every field of the screen, changed or not: ... an empty field as NUL characters.',
    source: READS,
    note: `${BASE_NOTE} The middle name, between Maybell and Mann, is emptied.`,
    steps: on10({ ACSMNAM: '' }, { press: 'F5' }),
    expect: {
      program: P,
      fields: { INFOMSG: COMMITTED },
      files: [{ op: 'REWRITE', cluster: 'CUSTDAT', key: '000000010', outcome: 'OK', recordIncludes: `Maybell${' '.repeat(18)}${'\u0000'.repeat(25)}Mann` }],
    },
  },
  {
    title: 'Bytes the program never sets are left as they were on file',
    rule: 'Bytes the program never sets. The original writes 188 bytes of the account record and 168 of the customer record from storage the source gives no value. The Java leaves those bytes as they were on file.',
    source: DIFFS,
    note: `${BASE_NOTE} In the sample records those bytes (the last 188 of the account, the last 168 of the customer) are spaces; no other run of the record is that long.`,
    steps: on10({}, { press: 'F5' }),
    expect: {
      program: P,
      fields: { INFOMSG: COMMITTED },
      files: [
        { op: 'REWRITE', cluster: 'ACCTDAT', key: '00000000010', outcome: 'OK', recordIncludes: ' '.repeat(188) },
        { op: 'REWRITE', cluster: 'CUSTDAT', key: '000000010', outcome: 'OK', recordIncludes: ' '.repeat(168) },
      ],
    },
  },
  // ---------------------------------------------------------------- known differences
  {
    title: 'A validated value cannot be altered by the request: closed fields come from the page as sent',
    rule: 'Closed fields. A terminal sends back what a closed field holds. The Java takes such a field from what the page was sent with, never from the request, so a request cannot name another account or alter validated values.',
    source: DIFFS,
    note: `${BASE_NOTE} The first name is validated as Maybelle; a hand-written request then sends Hacker in the closed field with F5.`,
    steps: on10({ ACSFNAM: 'Maybelle' }, { force: { ACSFNAM: 'Hacker' } }, { press: 'F5' }),
    expect: {
      program: P,
      fields: { INFOMSG: COMMITTED, ACSFNAM: 'Maybelle' },
      files: [{ op: 'REWRITE', cluster: 'CUSTDAT', key: '000000010', outcome: 'OK', recordIncludes: 'Maybelle' }],
    },
  },
  {
    title: 'A request cannot name another account in the closed account number',
    rule: 'Closed fields. ... The Java takes such a field from what the page was sent with, never from the request, so a request cannot name another account',
    source: DIFFS,
    note: `${BASE_NOTE} A hand-written request sends account 00000000003 in the closed account number; the save must still rewrite account 10.`,
    steps: [...fetch('00000000010'), { force: { ACCTSID: '00000000003' } }, { type: { ACSSTTE: 'OH' } }, { press: 'ENTER' }, { press: 'F5' }],
    expect: { program: P, fields: { ACCTSID: '00000000010', INFOMSG: COMMITTED }, files: SAVE_10 },
  },
  {
    title: 'Clear sends no field: on the first page the account number is not received',
    rule: 'What a terminal cannot send. Clear, PA1 and PA2 send no field; a request that names one is answered the same way.',
    source: DIFFS,
    note: 'Clear counts as Enter (every other key) with no field sent, so the account number typed is not supplied.',
    steps: [{ open: URL }, { type: { ACCTSID: '00000000002' } }, { press: 'CLEAR' }],
    expect: refused('ACCTSID', 'No input received', { fields: { ACCTSID: '*' } }),
  },
  {
    title: 'A value longer than its field is cut to the field\'s length',
    rule: 'What a terminal cannot send. ... A value longer than its field is cut to the field\'s length.',
    source: DIFFS,
    note: 'A hand-written request sends 000000000021234; cut to eleven it is account 2.',
    steps: [{ open: URL }, { force: { ACCTSID: '000000000021234' } }, { press: 'ENTER' }],
    expect: { program: P, message: '', fields: { ACCTSID: '00000000002', ACSFNAM: 'Enrico' } },
  },
];

export const checks: Check[] = drafts.map((d, i) => ({ id: `${P}-${String(i + 1).padStart(2, '0')}`, program: P, ...d }));
