/**
 * What the project found. Release-level findings come from building and reading the release; the
 * others explain the checks that did not match their note, each traced to the Java and to the
 * original COBOL.
 */

export interface Finding {
  id: string;
  title: string;
  kind: 'release' | 'known-differences' | 'notes' | 'kept-rule';
  summary: string;
  evidence: { label: string; href?: string }[];
  /** Checks that show it, by id. */
  checks?: string[];
}

const RELEASE = 'https://github.com/mechanical-orchard/aws-carddemo-imogen/blob/d4c99a6dc6efaafd069ba49ae9dd89489d043b14';
const WEB = `${RELEASE}/aws-carddemo-web/src/main/java/carddemo/web`;
const NOTES = `${RELEASE}/docs/programs`;
const COBOL = 'https://github.com/aws-samples/aws-mainframe-modernization-carddemo/blob/59cc6c2fd7ebd7ef7925cad552a01a4b8b6e4d5e/app/cbl';
const THIS = 'https://github.com/RobOHt/carddemo-screen-check/tree/main';

export const FINDINGS: Finding[] = [
  {
    id: 'build',
    kind: 'release',
    title: 'The release cannot be built outside Mechanical Orchard',
    summary:
      'Both modules resolve their libraries from a repository at file:///opt/mo-maven-cache, and none of the com.mechanicalorchard artifacts is published, so a clean checkout stops at its first step with "Non-resolvable import POM ... platform-bom:pom:2026-11-17.1 (absent)". The web module needs only eight classes of the data library, which this project supplies as a tested stand-in, so the seventeen screens build from the published source unchanged. The batch module needs Imogen\'s runtime and stays unbuildable here, and every test of the release needs the private screen-test harness or the mocobc oracle.',
    evidence: [
      { label: 'pom.xml, the repository at file:///opt/mo-maven-cache (lines 43 to 61)', href: `${RELEASE}/pom.xml#L43-L61` },
      { label: 'The stand-in and its 18 tests', href: `${THIS}/compat` },
    ],
  },
  {
    id: 'interest-ids',
    kind: 'known-differences',
    title: 'INTCALC interest transaction ids do not stay unique after 999,999',
    summary:
      'known-differences.md says that after 999,999 the original restarts its counter at 000000 while "The Java keeps counting, and every id stays unique." TransactionIds.next() keeps counting, but with %06d after a ten-character run date, so from the millionth id on an id has 17 characters, and the transaction record keeps the first 16 (as the method\'s own Javadoc says). The millionth id is therefore stored as 2022071800100000, the 100,000th id, and the ids from 1,000,000 to 1,000,009 all share it. The Java repeats ids too, only different ones. A test in this repository runs the published class, copied byte for byte, and shows it.',
    evidence: [
      { label: 'known-differences.md, Counters that run out of digits', href: `${RELEASE}/docs/known-differences.md#counters-that-run-out-of-digits` },
      { label: 'interest/TransactionIds.java, lines 26 to 33', href: `${RELEASE}/aws-carddemo-batch/src/main/java/carddemo/interest/TransactionIds.java#L26-L33` },
      { label: 'The reproducing test', href: `${THIS}/upstream-tests` },
    ],
  },
  {
    id: 'account-update-no-change',
    kind: 'notes',
    title: 'Account Update never answers "No change detected" for an account the screens can hold',
    summary:
      'The note says Enter with nothing changed answers "No change detected with respect to values fetched." The page sends the empty account group back, the program turns an empty or "*" group into LOW-VALUES, and the comparison trims only spaces, so it never equals the blank group every sample account stores, and no screen can store another (a save writes the group where the file keeps the zip). Every field rule runs instead, and for account 2 the untouched FICO score of 268 refuses the page with "FICO Score: should be between 300 and 850". The original COBOL does exactly the same, so the Java is faithful and the note describes a path neither can reach.',
    evidence: [
      { label: 'COACTUPC note, Fields and validation', href: `${NOTES}/COACTUPC/README.md#fields-and-validation` },
      { label: 'FetchedDetails.java, the group compared (line 68) and only spaces trimmed (lines 145 to 156)', href: `${WEB}/accountupdate/FetchedDetails.java#L56-L68` },
      { label: 'Original COACTUPC.cbl, an empty group becomes LOW-VALUES (lines 1213 to 1217)', href: `${COBOL}/COACTUPC.cbl#L1213-L1217` },
      { label: 'Original COACTUPC.cbl, the comparison with FUNCTION TRIM (lines 1681 to 1704)', href: `${COBOL}/COACTUPC.cbl#L1681-L1704` },
    ],
    checks: ['COACTUPC-25', 'COACTUPC-26', 'COACTUPC-27', 'COACTUPC-28'],
  },
  {
    id: 'transaction-list-short-page',
    kind: 'notes',
    title: 'After a short page, F8 on the transaction list goes on from an earlier full page',
    summary:
      'The note says F8 shows what comes after the page\'s last row. The program only remembers a page\'s last id when its tenth row is filled, so after a search that lists two rows at the end of the file, F7 and then F8 list transactions 11 to 20 from the earlier listing. The original COBOL keeps CDEMO-CT00-TRNID-LAST the same way, so the Java is faithful and the note leaves out the condition.',
    evidence: [
      { label: 'COTRN00C note, Keys', href: `${NOTES}/COTRN00C/README.md#keys` },
      { label: 'TransactionList.java, the last id taken from a filled tenth row (line 454)', href: `${WEB}/transactionlist/TransactionList.java#L450-L456` },
      { label: 'Original COTRN00C.cbl, TRNID-LAST set only WHEN 10 (lines 437 to 439)', href: `${COBOL}/COTRN00C.cbl#L437-L439` },
    ],
    checks: ['COTRN00C-42'],
  },
  {
    id: 'transaction-list-message',
    kind: 'notes',
    title: '"Invalid selection" on the transaction list is replaced by the end of file message',
    summary:
      'The note gives "Invalid selection. Valid value is S" for a selection other than S. When the listing that follows reaches the end of the file, its message "You have reached the bottom of the page..." replaces it. The original COBOL moves the first message, carries on (its send is commented out) and overwrites it on end of file, so the Java is faithful. The user list\'s note documents the same override; the transaction list\'s does not.',
    evidence: [
      { label: 'COTRN00C note, Fields and validation', href: `${NOTES}/COTRN00C/README.md#fields-and-validation` },
      { label: 'TransactionList.java, the message set (line 270) and replaced (line 520)', href: `${WEB}/transactionlist/TransactionList.java#L270` },
      { label: 'Original COTRN00C.cbl, the selection message with its send commented out (lines 196 to 203)', href: `${COBOL}/COTRN00C.cbl#L196-L203` },
      { label: 'Original COTRN00C.cbl, the end of file message (lines 636 to 643)', href: `${COBOL}/COTRN00C.cbl#L636-L643` },
    ],
    checks: ['COTRN00C-41'],
  },
  {
    id: 'transaction-add-amount',
    kind: 'notes',
    title: 'Transaction Add rewrites the amount only once both dates are well formed',
    summary:
      'The note says the amount comes back rewritten as a number (-00000000.00 as +00000000.00) with no condition. When a date is badly formed the page is refused first and the amount comes back as typed. The original COBOL sends the screen at the date format refusal before it reformats the amount, and the Java\'s own Javadoc states the condition, so the Java is faithful and the note leaves it out.',
    evidence: [
      { label: 'COTRN02C note, Fields and validation', href: `${NOTES}/COTRN02C/README.md#fields-and-validation` },
      { label: 'TransactionAdd.java, "Once both dates are well formed, the amount is rewritten" (lines 225 and 259 to 272)', href: `${WEB}/transactionadd/TransactionAdd.java#L259-L272` },
      { label: 'Original COTRN02C.cbl, date checks then the amount reformatted (lines 353 to 386)', href: `${COBOL}/COTRN02C.cbl#L353-L386` },
    ],
    checks: ['COTRN02C-56'],
  },
  {
    id: 'card-list-last-page',
    kind: 'notes',
    title: 'On the card list, the F8 that reaches the last page counts as the first F8 on it',
    summary:
      'The note says F8 on the last page shows the page again and "from the second time on" NO MORE PAGES TO DISPLAY. After seven F8 presses land on page 8, the very next F8 already shows the message. The original COBOL marks the last page as shown on the F8 that reaches it, and the release\'s own key test, which compares the Java with the oracle, expects exactly that, so the note\'s count is what is off.',
    evidence: [
      { label: 'COCRDLIC note, Keys', href: `${NOTES}/COCRDLIC/README.md#keys` },
      { label: 'CardList.java, the last page marked as shown (lines 532 to 542)', href: `${WEB}/cardlist/CardList.java#L532-L542` },
      { label: 'Original COCRDLIC.cbl, the last page marked as shown by the F8 that reaches it (lines 904 to 914)', href: `${COBOL}/COCRDLIC.cbl#L904-L914` },
      { label: 'The release\'s test f8OnTheLastPageSaysThereAreNoMorePages', href: `${RELEASE}/aws-carddemo-web/src/test/java/carddemo/screens/cocrdlic/CocrdlicKeysScreenTest.java#L74-L84` },
    ],
    checks: ['COCRDLIC-23'],
  },
  {
    id: 'user-list-search-id',
    kind: 'notes',
    title: 'F7 on the user list keeps the search id',
    summary:
      'The note says the search id "is blanked once the list is shown". Paging forward blanks it, paging back with F7 does not, so the id typed stays in the field. The original COBOL blanks it only in its forward paging, and the Java\'s Javadoc says "the search id stays as it came back", so the Java is faithful and the note is too general.',
    evidence: [
      { label: 'COUSR00C note, Fields and validation', href: `${NOTES}/COUSR00C/README.md#fields-and-validation` },
      { label: 'UserList.java, backward listing (lines 380 to 426)', href: `${WEB}/userlist/UserList.java#L380-L426` },
      { label: 'Original COUSR00C.cbl, the search id blanked in forward paging only (line 328)', href: `${COBOL}/COUSR00C.cbl#L328` },
    ],
    checks: ['COUSR00C-24'],
  },
  {
    id: 'admin-after-account-view',
    kind: 'notes',
    title: 'An administrator who visits Account View or a card screen loses the user screens',
    summary:
      'The four user screens are "for administrators only: a signed-on user whose stored type is A". On F3 Account View, Account Update and the card screens make the session\'s user a regular one, as the original sets CDEMO-USRTYP-USER in its communication area before it transfers. The access check on the user screens, one of the differences the release lists because a browser can open any address, reads that session type, so ADMIN001 is then sent to the main menu. The account and card screens\' notes say the user is lowered; the user screens\' notes, which speak of the stored type, do not.',
    evidence: [
      { label: 'COUSR00C note, URL and access', href: `${NOTES}/COUSR00C/README.md#url-and-access` },
      { label: 'AccountViewController.java, becomeRegularUser before F3 (line 78)', href: `${WEB}/accountview/AccountViewController.java#L78` },
      { label: 'AccessFilter.java, the session\'s type decides (line 65)', href: `${WEB}/access/AccessFilter.java#L65-L66` },
      { label: 'Original COACTVWC.cbl, SET CDEMO-USRTYP-USER (line 344)', href: `${COBOL}/COACTVWC.cbl#L344` },
      { label: 'known-differences.md, A browser is not a terminal (administrator screens check who is asking)', href: `${RELEASE}/docs/known-differences.md#a-browser-is-not-a-terminal` },
    ],
    checks: ['COUSR00C-04', 'COUSR01C-31', 'COUSR02C-37', 'COUSR03C-32'],
  },
  {
    id: 'lowercase-user',
    kind: 'kept-rule',
    title: 'A user added with a lower-case letter in the id can never sign on',
    summary:
      'User Add stores the id as typed and reports "User jdoe0001 has been added ...", while sign-on turns a to z to upper case before it reads the user file, so it looks for JDOE0001 and answers "User not found. Try again ...". The sign-on note states this as the original\'s rule and the Java keeps it on purpose. The x-ray shows the WRITE under jdoe0001 and the READ under JDOE0001. It is the kind of rule the release invites a business to change the way INTCALC-E2 was changed.',
    evidence: [{ label: 'COSGN00C note, Fields and validation', href: `${NOTES}/COSGN00C/README.md#fields-and-validation` }],
    checks: ['COSGN00C-12'],
  },
];
