/**
 * What the project found, beyond the per-check verdicts. Release-level findings come from building
 * and reading the release; check-level notes explain each check that differs from the notes.
 */

export interface Finding {
  id: string;
  title: string;
  kind: 'release' | 'difference' | 'kept-rule';
  summary: string;
  evidence: { label: string; href?: string }[];
  /** Checks that show it, by id. */
  checks?: string[];
}

const REPO = 'https://github.com/mechanical-orchard/aws-carddemo-imogen/blob/d4c99a6dc6efaafd069ba49ae9dd89489d043b14';

export const FINDINGS: Finding[] = [
  {
    id: 'build',
    kind: 'release',
    title: 'The release cannot be built outside Mechanical Orchard',
    summary:
      'Both modules resolve their libraries from a repository at file:///opt/mo-maven-cache, and none of the com.mechanicalorchard artifacts is published, so a clean checkout stops at the first step with "Non-resolvable import POM ... platform-bom:pom:2026-11-17.1 (absent)". The web module needs only eight classes of the data library, which this project supplies as a tested stand-in, so the seventeen screens build from the published source unchanged. The batch module needs Imogen\'s runtime and stays unbuildable here, and every test needs the private screen-test harness or the mocobc oracle.',
    evidence: [
      { label: 'pom.xml, repositories (lines 43 to 61)', href: `${REPO}/pom.xml#L43-L61` },
      { label: 'The stand-in and its tests', href: 'https://github.com/RobOHt/carddemo-screen-check/tree/main/compat' },
    ],
  },
  {
    id: 'interest-ids',
    kind: 'difference',
    title: 'INTCALC interest transaction ids do not stay unique after 999,999',
    summary:
      'known-differences.md says the original restarts its six-digit counter at 000000 after 999,999 while "The Java keeps counting, and every id stays unique." TransactionIds.next() does keep counting, but formats the count with %06d after a ten-character run date, so the millionth id has 17 characters, and the transaction record keeps the first 16 (as the method\'s own Javadoc says). The millionth id therefore reads 2022071800100000, which is the 100,000th id, and the ids from 1,000,000 to 1,000,009 all share it. The Java repeats ids too, only different ones. A unit test in this repository compiles the published TransactionIds.java and shows the collision.',
    evidence: [
      { label: 'known-differences.md, Counters that run out of digits', href: `${REPO}/docs/known-differences.md#counters-that-run-out-of-digits` },
      { label: 'interest/TransactionIds.java, lines 26 to 33', href: `${REPO}/aws-carddemo-batch/src/main/java/carddemo/interest/TransactionIds.java#L26-L33` },
      { label: 'The reproducing test', href: 'https://github.com/RobOHt/carddemo-screen-check/tree/main/upstream-tests' },
    ],
  },
  {
    id: 'lowercase-user',
    kind: 'kept-rule',
    title: 'A user added with a lower-case letter in the id can never sign on',
    summary:
      'User Add stores the id as typed and reports "User jdoe0001 has been added ...", while sign-on turns a to z to upper case before it reads the user file, so it looks for JDOE0001 and answers "User not found. Try again ...". The sign-on notes state this as the original\'s rule, and the Java keeps it on purpose. The x-ray shows the WRITE under jdoe0001 and the READ under JDOE0001 side by side. It is the kind of rule the release invites a business to change the way INTCALC-E2 was changed.',
    evidence: [{ label: 'COSGN00C notes, Fields and validation', href: `${REPO}/docs/programs/COSGN00C/README.md#fields-and-validation` }],
    checks: ['COSGN00C-12'],
  },
];
