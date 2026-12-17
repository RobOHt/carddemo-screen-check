import type { Check, Step } from '../src/model.js';

const SRC = 'docs/programs/COBIL00C/README.md';
const P = 'COBIL00C';

const SIGN_ON: Step = { signOn: { user: 'USER0001', password: 'PASSWORD' } };
const OPEN: Step = { open: '/bill-payment' };

// AWS's sample data: account 00000000002 owes 158.00 and has card 0923877193247330; account
// 00000000003 owes 147.00; account 00000000010 owes 159.00; account 00000000001 owes 194.00.
// The highest transaction id on file is 0000000996722787, so the first payment gets
// 0000000996722788.
const ACCT2 = '00000000002';
const CARD2 = '0923877193247330';
const FIRST_NEW_ID = '0000000996722788';
const PAID = `Payment successful.  Your Transaction ID is ${FIRST_NEW_ID}.`;
const INVALID_KEY = 'Invalid key pressed. Please see below...';

/** Signs on, opens the form and looks an account up (confirmation left blank). */
const lookUp = (account: string): Step[] => [SIGN_ON, OPEN, { type: { ACTIDIN: account } }, { press: 'ENTER' }];

/** Signs on, opens the form and pays an account with the number and Y on one Enter. */
const pay = (account: string): Step[] => [SIGN_ON, OPEN, { type: { ACTIDIN: account, CONFIRM: 'Y' } }, { press: 'ENTER' }];

export const checks: Check[] = [
  // ---------------------------------------------------------------- URL and access
  {
    id: 'COBIL00C-01',
    program: P,
    title: 'With nobody signed on the address leads to the sign-on screen',
    rule: '/bill-payment, for any signed-on session ... Asked for with nobody signed on, it redirects to the sign-on screen, as the original transfers to COSGN00C when started without a communication area.',
    source: `${SRC}#url-and-access`,
    steps: [OPEN],
    expect: { program: 'COSGN00C', path: '/signon', writesNothing: true },
  },
  {
    id: 'COBIL00C-02',
    program: P,
    title: 'Opening the address shows the empty form with the cursor in the account number',
    rule: 'It is reached ... by opening the address: the empty form, no message, cursor in the account number. ... the balance (CURBAL) is protected.',
    source: `${SRC}#url-and-access`,
    note: 'The page has buttons for Enter (Continue), F3 (Back) and F4 (Clear).',
    steps: [SIGN_ON, OPEN],
    expect: {
      program: P,
      path: '/bill-payment',
      message: '',
      cursor: 'ACTIDIN',
      keys: ['ENTER', 'F3', 'F4'],
      unprotected: ['ACTIDIN', 'CONFIRM'],
      fields: { ACTIDIN: '', CURBAL: '', CONFIRM: '' },
      writesNothing: true,
    },
  },
  {
    id: 'COBIL00C-03',
    program: P,
    title: 'An administrator may use the form too',
    rule: '/bill-payment, for any signed-on session; the program tests no user type',
    source: `${SRC}#url-and-access`,
    steps: [{ signOn: { user: 'ADMIN001', password: 'PASSWORD' } }, OPEN],
    expect: { program: P, path: '/bill-payment', message: '', fields: { ACTIDIN: '', CURBAL: '', CONFIRM: '' } },
  },
  {
    id: 'COBIL00C-04',
    program: P,
    title: 'Option 10 of the main menu opens the empty form',
    rule: 'It is reached from the main menu (COMEN01C), option 10 ...: the empty form, no message, cursor in the account number. The key that brought the user is not a key of the form',
    source: `${SRC}#url-and-access`,
    steps: [SIGN_ON, { type: { OPTION: '10' } }, { press: 'ENTER' }],
    expect: { program: P, path: '/bill-payment', message: '', cursor: 'ACTIDIN', fields: { ACTIDIN: '', CURBAL: '', CONFIRM: '' }, writesNothing: true },
  },
  {
    id: 'COBIL00C-05',
    program: P,
    title: 'Values carried by the opening request are not judged',
    rule: 'by opening the address: the empty form, no message, cursor in the account number. ... nothing the request carries is judged.',
    source: `${SRC}#url-and-access`,
    note: 'The address is opened with an account number, a Y and a key in its query.',
    steps: [SIGN_ON, { open: `/bill-payment?ACTIDIN=${ACCT2}&CONFIRM=Y&key=ENTER` }],
    expect: { program: P, message: '', fields: { ACTIDIN: '', CURBAL: '', CONFIRM: '' }, writesNothing: true },
  },
  {
    id: 'COBIL00C-06',
    program: P,
    title: 'Any signed-on user may look up any account',
    rule: 'the program tests no user type and does not ask whose account it is, so whoever is signed on may look up and pay any account.',
    source: `${SRC}#url-and-access`,
    note: 'USER0001 looks up account 00000000050.',
    steps: lookUp('00000000050'),
    expect: { program: P, message: 'Confirm to make a bill payment...', fields: { CURBAL: '+0000000492.00' } },
  },

  // ---------------------------------------------------------------- Keys
  {
    id: 'COBIL00C-07',
    program: P,
    title: 'F3 returns to the main menu that opened the form without reading the fields',
    rule: 'F3 (Back): Transfers to the program that opened the form, the main menu when none is named. No field is read.',
    source: `${SRC}#keys`,
    steps: [SIGN_ON, { type: { OPTION: '10' } }, { press: 'ENTER' }, { type: { ACTIDIN: ACCT2, CONFIRM: 'Y' } }, { press: 'F3' }],
    expect: { program: 'COMEN01C', path: '/menu', writesNothing: true },
  },
  {
    id: 'COBIL00C-08',
    program: P,
    title: 'F4 blanks the three fields and the message',
    rule: 'F4 (Clear): Blanks the three fields and the message. Nothing is read or written.',
    source: `${SRC}#keys`,
    note: 'Pressed after a lookup, with the balance and the confirmation prompt on the page.',
    steps: [...lookUp(ACCT2), { type: { CONFIRM: 'Y' } }, { press: 'F4' }],
    expect: { program: P, message: '', cursor: 'ACTIDIN', fields: { ACTIDIN: '', CURBAL: '', CONFIRM: '' }, writesNothing: true },
  },
  {
    id: 'COBIL00C-09',
    program: P,
    title: 'Another key shows the form as sent with the invalid-key message',
    rule: 'Every other key: The form as it was sent, with Invalid key pressed. Please see below.... Nothing is read or written.',
    source: `${SRC}#keys`,
    note: 'F5 is pressed after a lookup with Y typed: nothing may be paid.',
    steps: [...lookUp(ACCT2), { type: { CONFIRM: 'Y' } }, { press: 'F5' }],
    expect: {
      program: P,
      message: INVALID_KEY,
      fields: { ACTIDIN: ACCT2, CURBAL: '+0000000158.00', CONFIRM: 'Y' },
      writesNothing: true,
    },
  },
  {
    id: 'COBIL00C-10',
    program: P,
    title: 'Clear gets the invalid-key message on an empty form',
    rule: 'What a terminal cannot send. Clear, PA1 and PA2 send no field and get the invalid-key message on an empty form; a request that names one gets the same.',
    source: `${SRC}#known-differences-from-the-original`,
    steps: [...lookUp(ACCT2), { type: { CONFIRM: 'Y' } }, { press: 'CLEAR' }],
    expect: { program: P, message: INVALID_KEY, fields: { ACTIDIN: '', CURBAL: '', CONFIRM: '' }, writesNothing: true },
  },

  // ---------------------------------------------------------------- Fields and validation
  {
    id: 'COBIL00C-11',
    program: P,
    title: 'An empty account number is judged first, whatever the confirmation holds',
    rule: 'Account number: Not blank. Judged first, whatever the confirmation holds. Acct ID can NOT be empty...',
    source: `${SRC}#fields-and-validation`,
    note: 'An invalid confirmation is typed with no account number.',
    steps: [SIGN_ON, OPEN, { type: { CONFIRM: 'X' } }, { press: 'ENTER' }],
    expect: { program: P, message: 'Acct ID can NOT be empty...', cursor: 'ACTIDIN', fields: { ACTIDIN: '', CONFIRM: 'X' }, writesNothing: true },
  },
  {
    id: 'COBIL00C-12',
    program: P,
    title: 'N with the account number clears the form before anything is read',
    rule: 'Confirmation: N or n clears the form as F4 does, before any file is read. (no message)',
    source: `${SRC}#fields-and-validation`,
    steps: [SIGN_ON, OPEN, { type: { ACTIDIN: ACCT2, CONFIRM: 'N' } }, { press: 'ENTER' }],
    expect: { program: P, message: '', cursor: 'ACTIDIN', fields: { ACTIDIN: '', CURBAL: '', CONFIRM: '' }, writesNothing: true },
  },
  {
    id: 'COBIL00C-13',
    program: P,
    title: 'A lower-case n after a lookup clears the form too',
    rule: 'Confirmation: N or n clears the form as F4 does, before any file is read.',
    source: `${SRC}#fields-and-validation`,
    steps: [...lookUp(ACCT2), { type: { CONFIRM: 'n' } }, { press: 'ENTER' }],
    expect: { program: P, message: '', fields: { ACTIDIN: '', CURBAL: '', CONFIRM: '' }, writesNothing: true },
  },
  {
    id: 'COBIL00C-14',
    program: P,
    title: 'A confirmation other than Y or N is refused',
    rule: 'Confirmation: Y, y, N, n or blank. Invalid value. Valid values are (Y/N)...',
    source: `${SRC}#fields-and-validation`,
    steps: [SIGN_ON, OPEN, { type: { ACTIDIN: ACCT2, CONFIRM: 'X' } }, { press: 'ENTER' }],
    expect: { program: P, message: 'Invalid value. Valid values are (Y/N)...', cursor: 'CONFIRM', fields: { ACTIDIN: ACCT2, CONFIRM: 'X' }, writesNothing: true },
  },
  {
    id: 'COBIL00C-15',
    program: P,
    title: 'Account number 1 is not account 00000000001',
    rule: 'Account number: An account with exactly this number exists. No zero fill, no trimming, no numeric test: 1 is not account 00000000001. Account ID NOT found... ... the first ten characters stay and the eleventh is completed to a digit',
    source: `${SRC}#fields-and-validation`,
    note: 'Typed "1" is read as "1", nine spaces, and the eleventh character (a space) completed to the digit 0.',
    steps: lookUp('1'),
    expect: {
      program: P,
      message: 'Account ID NOT found...',
      cursor: 'ACTIDIN',
      files: [{ op: 'READ', cluster: 'ACCTDAT', key: '1         0', outcome: 'NOT-FOUND' }],
      writesNothing: true,
    },
  },
  {
    id: 'COBIL00C-16',
    program: P,
    title: 'Ten digits read the account whose number ends in 0',
    rule: 'the number typed is moved to a numeric key: the first ten characters stay and the eleventh is completed to a digit, so ten digits alone are the account whose number ends in 0',
    source: `${SRC}#fields-and-validation`,
    note: '0000000001 reads account 00000000010, which owes 159.00.',
    steps: lookUp('0000000001'),
    expect: {
      program: P,
      message: 'Confirm to make a bill payment...',
      fields: { CURBAL: '+0000000159.00' },
      files: [{ op: 'READ', cluster: 'ACCTDAT', key: '00000000010', outcome: 'OK' }],
    },
  },
  {
    id: 'COBIL00C-17',
    program: P,
    title: 'A final A reads as 1',
    rule: 'the eleventh is completed to a digit ... and a final A reads as 1.',
    source: `${SRC}#fields-and-validation`,
    note: '0000000000A reads account 00000000001, which owes 194.00.',
    steps: lookUp('0000000000A'),
    expect: {
      program: P,
      message: 'Confirm to make a bill payment...',
      fields: { CURBAL: '+0000000194.00' },
      files: [{ op: 'READ', cluster: 'ACCTDAT', key: '00000000001', outcome: 'OK' }],
    },
  },
  {
    id: 'COBIL00C-18',
    program: P,
    title: 'A blank confirmation shows the balance and asks for it',
    rule: 'Confirmation: Blank: the balance is shown and the confirmation asked for. Confirm to make a bill payment... ... the balance read is shown as +9999999999.99. ... The account number (ACTIDIN, 11 characters) and the confirmation (CONFIRM, 1 character) can be typed into in every answer ... Account file ACCTDAT: read for update at each Enter that passes the first rules',
    source: `${SRC}#fields-and-validation`,
    steps: lookUp(ACCT2),
    expect: {
      program: P,
      message: 'Confirm to make a bill payment...',
      cursor: 'CONFIRM',
      unprotected: ['ACTIDIN', 'CONFIRM'],
      fields: { ACTIDIN: ACCT2, CURBAL: '+0000000158.00', CONFIRM: '' },
      files: [{ op: 'READ', cluster: 'ACCTDAT', key: ACCT2, outcome: 'OK' }],
      writesNothing: true,
    },
  },
  {
    id: 'COBIL00C-19',
    program: P,
    title: 'Y after a lookup pays and blanks the fields with a green message',
    rule: 'Confirmation: Y or y: the payment is made, the fields are blanked. Payment successful.  Your Transaction ID is <id>. (green)',
    source: `${SRC}#fields-and-validation`,
    steps: [...lookUp(ACCT2), { type: { CONFIRM: 'Y' } }, { press: 'ENTER' }],
    expect: {
      program: P,
      message: PAID,
      messageKind: 'success',
      unprotected: ['ACTIDIN', 'CONFIRM'],
      fields: { ACTIDIN: '', CURBAL: '', CONFIRM: '' },
      files: [
        { op: 'WRITE', cluster: 'TRANSACT', key: FIRST_NEW_ID, outcome: 'OK' },
        { op: 'REWRITE', cluster: 'ACCTDAT', key: ACCT2, outcome: 'OK' },
      ],
    },
  },
  {
    id: 'COBIL00C-20',
    program: P,
    title: 'A lower-case y typed with the number on the first Enter pays at once',
    rule: 'Confirmation: Y or y: the payment is made ... a Y typed with the number on the first Enter pays at once',
    source: `${SRC}#fields-and-validation`,
    note: 'Account 00000000003 owes 147.00.',
    steps: [SIGN_ON, OPEN, { type: { ACTIDIN: '00000000003', CONFIRM: 'y' } }, { press: 'ENTER' }],
    expect: {
      program: P,
      message: PAID,
      messageKind: 'success',
      files: [
        { op: 'WRITE', cluster: 'TRANSACT', key: FIRST_NEW_ID, outcome: 'OK', recordIncludes: '0000001470{999999999' },
        { op: 'REWRITE', cluster: 'ACCTDAT', key: '00000000003', outcome: 'OK' },
      ],
    },
  },
  {
    id: 'COBIL00C-21',
    program: P,
    title: 'Another number typed over a looked-up one pays that account its balance on file',
    rule: 'The program remembers nothing between two keys. The account paid is the one whose number comes back with the Y ... another number typed over a looked-up one pays that other account. The amount is the balance on file at that moment, not the one the page showed.',
    source: `${SRC}#fields-and-validation`,
    note: 'Account 00000000003 (147.00) is looked up, then 00000000002 (158.00) is typed over it with Y.',
    steps: [...lookUp('00000000003'), { type: { ACTIDIN: ACCT2, CONFIRM: 'Y' } }, { press: 'ENTER' }],
    expect: {
      program: P,
      message: PAID,
      files: [
        { op: 'REWRITE', cluster: 'ACCTDAT', key: ACCT2, outcome: 'OK' },
        { op: 'WRITE', cluster: 'TRANSACT', key: FIRST_NEW_ID, outcome: 'OK', recordIncludes: '0000001580{999999999' },
      ],
    },
  },
  {
    id: 'COBIL00C-22',
    program: P,
    title: 'A balance of zero has nothing to pay',
    rule: 'Balance: Above zero; the balance read is shown as +9999999999.99. You have nothing to pay...',
    source: `${SRC}#fields-and-validation`,
    note: 'No sample account owes nothing, so account 00000000002 is paid first and then looked up again.',
    steps: [...pay(ACCT2), { type: { ACTIDIN: ACCT2 } }, { press: 'ENTER' }],
    expect: {
      program: P,
      message: 'You have nothing to pay...',
      cursor: 'ACTIDIN',
      fields: { ACTIDIN: ACCT2, CURBAL: '+0000000000.00' },
      files: [{ op: 'READ', cluster: 'ACCTDAT', key: ACCT2, outcome: 'OK' }],
      writesNothing: true,
    },
  },
  {
    id: 'COBIL00C-23',
    program: P,
    title: 'Y does not pay a balance of zero',
    rule: 'Enter judges in this order and gives one answer: ... Balance: Above zero ... You have nothing to pay... ... Confirmation: Y or y: the payment is made',
    source: `${SRC}#fields-and-validation`,
    steps: [...pay(ACCT2), { type: { ACTIDIN: ACCT2, CONFIRM: 'Y' } }, { press: 'ENTER' }],
    expect: { program: P, message: 'You have nothing to pay...', fields: { CURBAL: '+0000000000.00' }, writesNothing: true },
  },
  {
    id: 'COBIL00C-24',
    program: P,
    title: 'Input longer than the account number is cut to its length',
    rule: 'What a terminal cannot send. ... Input longer than a field is cut to its length',
    source: `${SRC}#known-differences-from-the-original`,
    note: 'Three characters too many are sent; what remains is account 00000000002.',
    steps: [SIGN_ON, OPEN, { force: { ACTIDIN: '00000000002999' } }, { press: 'ENTER' }],
    expect: {
      program: P,
      message: 'Confirm to make a bill payment...',
      fields: { CURBAL: '+0000000158.00' },
      files: [{ op: 'READ', cluster: 'ACCTDAT', key: ACCT2, outcome: 'OK' }],
    },
  },

  // ---------------------------------------------------------------- Reads and writes
  {
    id: 'COBIL00C-25',
    program: P,
    title: 'A payment reads the highest transaction id and writes the next one',
    rule: 'Transaction file TRANSACT (CVTRA05Y): a payment reads the highest id backward and writes one 350-byte record under that id plus one ... type 02, category 0002, source POS TERM, description BILL PAYMENT - ONLINE',
    source: `${SRC}#reads-and-writes`,
    note: 'The highest sample id is 0000000996722787.',
    steps: pay(ACCT2),
    expect: {
      program: P,
      files: [
        { op: 'READ', cluster: 'TRANSACT', key: '0000000996722787', outcome: 'OK' },
        { op: 'WRITE', cluster: 'TRANSACT', key: FIRST_NEW_ID, outcome: 'OK', recordIncludes: `${FIRST_NEW_ID}020002POS TERM  BILL PAYMENT - ONLINE ` },
      ],
    },
  },
  {
    id: 'COBIL00C-26',
    program: P,
    title: 'The payment transaction holds the amount, the merchant fields, the card and the moment',
    rule: 'Transaction file TRANSACT: ... the amount, merchant id 999999999, name BILL PAYMENT, city and ZIP N/A, the card number, both timestamps the moment of the payment.',
    source: `${SRC}#reads-and-writes`,
    note: 'Account 00000000002 owes 158.00 (a signed amount, nine digits before the point); its card is 0923877193247330. The instance\'s clock is fixed at 2026-12-17 15:00:00.',
    steps: pay(ACCT2),
    expect: {
      program: P,
      files: [
        { op: 'WRITE', cluster: 'TRANSACT', key: FIRST_NEW_ID, outcome: 'OK', recordIncludes: '0000001580{999999999BILL PAYMENT ' },
        { op: 'WRITE', cluster: 'TRANSACT', key: FIRST_NEW_ID, outcome: 'OK', recordIncludes: `N/A${' '.repeat(47)}N/A${' '.repeat(7)}${CARD2}` },
        {
          op: 'WRITE',
          cluster: 'TRANSACT',
          key: FIRST_NEW_ID,
          outcome: 'OK',
          recordIncludes: `${CARD2}2026-12-17 15:00:00.0000002026-12-17 15:00:00.000000`,
        },
      ],
    },
  },
  {
    id: 'COBIL00C-27',
    program: P,
    title: 'The card number comes from the cross-reference by account',
    rule: 'Card cross-reference by account, CXACAIX (CVACT03Y): read by a payment for the card number.',
    source: `${SRC}#reads-and-writes`,
    note: 'The record store has no alternate index; the x-ray shows the read by account as a pass over CCXREF.',
    steps: pay(ACCT2),
    expect: {
      program: P,
      files: [
        { op: 'START-BEGIN', cluster: 'CCXREF', outcome: 'OK' },
        { op: 'READ-NEXT', cluster: 'CCXREF', outcome: 'OK' },
        { op: 'WRITE', cluster: 'TRANSACT', key: FIRST_NEW_ID, outcome: 'OK', recordIncludes: CARD2 },
      ],
    },
  },
  {
    id: 'COBIL00C-28',
    program: P,
    title: 'The account is rewritten with the balance less the amount and every other field as read',
    rule: 'Account file ACCTDAT (CVACT01Y): read for update at each Enter that passes the first rules; a payment rewrites it with the current balance less the amount, every other field as read.',
    source: `${SRC}#reads-and-writes`,
    note: 'Sample account 00000000002: status Y, balance 158.00, credit limit 6130.00, cash limit 5448.00, dates 2013-06-19, 2024-08-11, 2024-08-11, cycle amounts zero. After paying 158.00 the balance is zero.',
    steps: pay(ACCT2),
    expect: {
      program: P,
      files: [
        { op: 'READ', cluster: 'ACCTDAT', key: ACCT2, outcome: 'OK' },
        {
          op: 'REWRITE',
          cluster: 'ACCTDAT',
          key: ACCT2,
          outcome: 'OK',
          recordIncludes: '00000000002Y00000000000{00000061300{00000054480{2013-06-192024-08-112024-08-1100000000000{00000000000{A000000000',
        },
      ],
    },
  },
];
