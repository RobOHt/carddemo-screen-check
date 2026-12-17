/** The seventeen screens, in the groups a reader thinks in, with the names the notes give them. */
export interface ScreenInfo {
  program: string;
  name: string;
  transaction: string;
  path: string;
}

export interface ScreenGroup {
  name: string;
  screens: ScreenInfo[];
}

export const GROUPS: ScreenGroup[] = [
  {
    name: 'Sign-on and menus',
    screens: [
      { program: 'COSGN00C', name: 'Sign-on', transaction: 'CC00', path: '/signon' },
      { program: 'COMEN01C', name: 'Main menu', transaction: 'CM00', path: '/menu' },
      { program: 'COADM01C', name: 'Admin menu', transaction: 'CA00', path: '/admin' },
    ],
  },
  {
    name: 'Accounts',
    screens: [
      { program: 'COACTVWC', name: 'Account view', transaction: 'CAVW', path: '/accounts/view' },
      { program: 'COACTUPC', name: 'Account update', transaction: 'CAUP', path: '/accounts/update' },
    ],
  },
  {
    name: 'Cards',
    screens: [
      { program: 'COCRDLIC', name: 'Card list', transaction: 'CCLI', path: '/cards' },
      { program: 'COCRDSLC', name: 'Card detail', transaction: 'CCDL', path: '/cards/view' },
      { program: 'COCRDUPC', name: 'Card update', transaction: 'CCUP', path: '/cards/update' },
    ],
  },
  {
    name: 'Transactions',
    screens: [
      { program: 'COTRN00C', name: 'Transaction list', transaction: 'CT00', path: '/transactions' },
      { program: 'COTRN01C', name: 'Transaction view', transaction: 'CT01', path: '/transactions/view' },
      { program: 'COTRN02C', name: 'Transaction add', transaction: 'CT02', path: '/transactions/add' },
      { program: 'COBIL00C', name: 'Bill payment', transaction: 'CB00', path: '/bill-payment' },
      { program: 'CORPT00C', name: 'Transaction reports', transaction: 'CR00', path: '/reports' },
    ],
  },
  {
    name: 'Users',
    screens: [
      { program: 'COUSR00C', name: 'User list', transaction: 'CU00', path: '/admin/users' },
      { program: 'COUSR01C', name: 'User add', transaction: 'CU01', path: '/admin/users/add' },
      { program: 'COUSR02C', name: 'User update', transaction: 'CU02', path: '/admin/users/update' },
      { program: 'COUSR03C', name: 'User delete', transaction: 'CU03', path: '/admin/users/delete' },
    ],
  },
];

export const SCREENS: ScreenInfo[] = GROUPS.flatMap((g) => g.screens);

export function screenName(program: string): string {
  return SCREENS.find((s) => s.program === program)?.name ?? program;
}

export const UPSTREAM_REPO = 'https://github.com/mechanical-orchard/aws-carddemo-imogen';
export const UPSTREAM_SHA = 'd4c99a6dc6efaafd069ba49ae9dd89489d043b14';
export const THIS_REPO = 'https://github.com/RobOHt/carddemo-screen-check';

/** A link to the rule's place in the release's notes, at the commit the checks ran against. */
export function sourceUrl(source: string): string {
  const [path, anchor] = source.split('#');
  return `${UPSTREAM_REPO}/blob/${UPSTREAM_SHA}/${path}${anchor ? `#${anchor}` : ''}`;
}
