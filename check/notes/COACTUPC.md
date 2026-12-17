# COACTUPC (account update): checks and findings

Source: `docs/programs/COACTUPC/README.md` of aws-carddemo-imogen. Checks: `check/cases/COACTUPC.ts`.
Run against `http://127.0.0.1:18081` (clock 2026-12-17T15:00:00Z): **96 checks, 92 match, 4 differ.**
The 4 that differ (25 to 28) are one genuine difference, described below.

Most field checks use account 10. Its customer (Maybell Creola Mann) passes every rule but one: the
state CT with ZIP 44803 is not a pair of the table. The checks type the state as OH (OH44 is a pair) so
that only the field under test can be refused; check 76 uses the stored CT to produce
`Invalid zip code for state`. No sample customer passes every rule as stored.

## Rules covered

| Rule (section) | Checks |
|---|---|
| `/accounts/update` for anyone, no sign-on, no user type tested; the first page asks `Enter or update id of account to update`; only the account number is open (URL and access, Fields) | 01, 03 |
| Reached from the main menu, option 2 (URL and access) | 02 |
| No number carried by another screen is looked up (URL and access) | 04 |
| Enter on the first page looks the account up and shows it (Keys) | 05 |
| On a shown or refused account 40 fields are open; account number, customer id and country closed (Fields) | 06, 13 |
| Reads CCXREF through CXACAIX by account, then ACCTDAT, then CUSTDAT (Reads and writes) | 07, 12, 13 |
| A change that passes is shown with every field closed and `Changes validated.Press F5 to save` (Keys, Fields) | 08, and every "accepted" check |
| F5 while a validated change waits: reads both records for update, rewrites both, `Changes committed to database`; the empty message line marked as a success (Keys, Reads and writes, Known differences: the save's mark) | 09 |
| F17 is F5 (Keys) | 10 |
| F5 in any other state is Enter (Keys) | 11 |
| F12 once an account was fetched: reads it again, shows it as on file, drops what was typed (Keys) | 12 |
| F24 is F12, also on a validated change (Keys) | 13 |
| F12 on the first page is Enter (Keys) | 14 |
| Every other key is Enter; no invalid-key message (Keys) | 15 |
| F3 leaves for the main menu before anything is read or checked (Keys) | 16 |
| F15 is F3; typed changes are neither checked nor saved (Keys) | 17 |
| After F3 the user goes on as a regular user (Keys) | 18 |
| After a save the next key of any kind but F3 shows the first page again (Keys) | 19 (Enter), 20 (F12) |
| Account number: supplied, `No input received`, red `*` (Fields) | 21 |
| Account number: eleven digits, not all zero, `Account Number if supplied must be a 11 digit Non-Zero Number` (Fields) | 22, 23 |
| Not in the cross-reference: `Account:<number> not found in Cross ref file. ...` (Reads and writes) | 24 |
| Enter with nothing changed: `No change detected with respect to values fetched.`; letter case, blanks around a text and another spelling of the same amount are no change (Fields) | 25, 26, 27, 28 (**differ**) |
| Account Status: supplied and not `0`, then `Y` or `N` in upper case (Fields) | 29, 30, 31 |
| Primary Card Holder: `Y` or `N` (Fields) | 32 |
| The four dates, each part supplied: `<name> : Year/Month/Day must be supplied.` (Fields) | 33, 34, 35 |
| Year four digits beginning 19 or 20; month 1 to 12; day 1 to 31 (Fields) | 36, 37, 38, 39 |
| The day exists in the month: 31 days, 30 days, not a leap year (Fields) | 40, 41, 42 |
| A leap day is accepted; the dates are not compared with each other (Fields) | 43, 44 |
| Short date and phone parts are zero-filled from the left (Fields) | 45 |
| A character that is no digit where a number is compared (`+` in a month) gets the field's message (Known differences) | 46 |
| Date of birth before today, `Date of Birth:cannot be in the future` (today itself too) (Fields) | 47, 48 |
| Amounts: supplied; a number; `<name> is not valid`; the fourth name cut to `Current Cycle Credit Limi` (Fields) | 49, 50, 51 |
| Amounts accept `$`, commas, a sign before or behind, `CR` behind; no range (Fields) | 52, 53 |
| Amounts: decimals past the second and a tenth digit before the point are dropped; written as signed numbers (Fields, Reads and writes) | 54 |
| SSN: each part supplied, all digits, not zero; first not 666 or 900 to 999; the other two checked only when the first is non-zero digits (Fields) | 55, 56, 57, 58, 59, 60, 61 |
| FICO Score: 300 to 850, not zero (Fields) | 62, 63, 64 |
| First Name, Last Name, City: supplied, letters and spaces only; a lone `*` is not supplied (Fields) | 65, 66, 67, 68 |
| Middle Name: empty, or letters and spaces (Fields) | 69, 70 |
| Address Line 1: supplied; spaces are not supplied (Fields) | 71 |
| State: letters, a code of the table; nothing is upper-cased (Fields) | 72, 73, 74 |
| Zip: digits, not zero (Fields) | 75 |
| State with zip: a pair of the table, `Invalid zip code for state` (Fields) | 76 |
| Phones: area code of the table, not zero, three digits; prefix supplied; line number four digits; all parts empty accepted (Fields) | 77, 78, 79, 80, 81, 82 |
| EFT Account Id: ten digits, not zero (Fields) | 83, 84 |
| Second address line, government id, account group: no rule (Fields) | 85 |
| The first rule broken gives the message, every refused field is marked, an empty one with `*`, the cursor goes to the first (Fields) | 86, and errors/cursor in every refusal check |
| Order: each date followed by an amount (Fields) | 87 |
| Enter on a refused account checks again; the corrected change is validated (Keys) | 88 |
| Written as `YYYY-MM-DD` and `(aaa)bbb-cccc` (Reads and writes) | 89 |
| The group is written where the file's layout has `ACCT-ADDR-ZIP` (Reads and writes) | 90 |
| An empty field is written as NUL characters (Reads and writes) | 91 |
| Bytes the program never sets are left as they were on file (Known differences) | 92 |
| Closed fields come from the page as sent: a request cannot alter validated values or name another account (Known differences) | 93, 94 |
| Clear sends no field (Known differences) | 95 |
| A value longer than its field is cut to the field's length (Known differences) | 96 |
| The message line is always an error (Fields) | messageKind in every refusal check |

## Rules skipped

| Rule | Why |
|---|---|
| `Record changed by some one else. Please review` (F5 finds the records changed since they were fetched; the page keeps the old values until F12) | Needs the records changed between the fetch and F5 by another session, or the same save sent twice. A check drives one page in one session, and the runner has no step to go back and resend an earlier page; the page state is sealed (AES-GCM) so `force` cannot recreate it. |
| The same save sent twice finds the records changed and is refused (Known differences: Sessions) | Same reason: needs an earlier page resent. |
| F5's compare ignores letter case, date separators and the account's zip | Only visible through the path above. |
| `Could not lock account record for update`; a customer that cannot be read for update answered as committed; `Update of record failed` with the account's rewrite undone | Need a file that fails mid-request. |
| `... not found in Acct Master file. ...`, `CustId:<id> not found in customer master. ...`, `File Error: READ on <file> ...` (an account with several cards included) | No such data: every sample account has exactly one cross-reference naming an existing account and customer, and no screen writes the cross-reference file or removes records. |
| Country (closed) is checked all the same | The country is closed and comes from the page as sent; every sample customer has `USA`, so it cannot be refused. |
| `carddemo.numeric.invalid-digit=program-check` ends the request as the abend routine does; an account whose stored amounts are no numbers | The first needs an instance started with another option; the second needs data no screen can write. |
| Where the original puts the cursor in a closed field, the focus goes to the next open one | The notes do not say where the original puts the cursor in that case, so there is no expected field. |
| Two tabs each save their own account | A check drives one page in one browser context. |

## Genuine difference: Enter with nothing changed never answers "No change detected"

- **Rule** (Fields and validation): "Enter with nothing changed answers `No change detected with respect to
  values fetched.`; letter case, blanks around a text and another spelling of the same amount are no
  change."
- **Steps** (checks 25 to 28): open `/accounts/update`, type `00000000002`, Enter (account 2 is shown),
  then Enter with nothing typed (25), with `ENRICO` / `rosenbaum` (26), with `  Enrico` / ` April ` (27),
  or with credit limit `$6,130` and balance `158.0` (28).
- **The notes say**: `No change detected with respect to values fetched.`
- **The Java does**: treats the page as changed and runs every check. It answers
  `FICO Score: should be between 300 and 850` and marks ACSTFCO, ACSSTTE, ACSZIPC, ACSPH1A and ACSPH2A
  (the values customer 000000002 is stored with fail those rules); the information line stays
  `Update account details presented above.`
- **Evidence** (`out-A/results.json`, run of 2026-12-17): x-ray exchanges 1163, 1166, 1169 and 1172 are the
  POSTs of that last Enter. Each sent every field exactly as the page showed it, among them `AADDGRP: ""`
  (the account group, shown empty), and made no record store request. Screenshots
  `out-A/shots/COACTUPC-25.png` to `-28.png`.
- **Why** (aws-carddemo-web, `carddemo/web/accountupdate/`):
  - `AccountUpdatePage.java:230` shows the stored group, ten blanks, as an empty field.
  - `PageInput.java:85-86` (`emptyIfNotFilledIn`) turns the field that comes back empty into NUL
    characters ("never filled in").
  - `FetchedDetails.java:68` compares the group with `sameLetters(input.of(form.groupId), old.getGroupId())`,
    and `trimSpaces` (`FetchedDetails.java:145-156`) trims only spaces: "a field that is empty (never filled
    in) does not equal a blank one" (also the comment at line 54: "A field that came back empty (never
    filled in) equals nothing a record holds"). The blank group therefore always counts as a change.
  - All 50 sample accounts hold blanks in the group (by the file layout `A000000000` sits in
    `ACCT-ADDR-ZIP`), and no screen can put anything else there: a save writes the group into
    `ACCT-ADDR-ZIP` (`AccountSave.java:90`, as the notes say, check 90). So no account can ever get
    the documented answer, and the three "no change" spellings cannot be observed either.

## Runner capabilities missing (worked around)

- PA1 and PA2 are not run separately: they are the same rule as Clear (check 95).
- **No negative or ordered request expectation.** `files` asserts that a request was made, not that one
  was not, nor their order. "Before anything is read" (16, 17) and "nothing else is read" are asserted
  with `writesNothing` only; `out-A/results.json` shows the F3 and F15 exchanges with no request at
  all, and lookups in the order CCXREF browse, ACCTDAT, CUSTDAT.
- **No step to resend an earlier page, and one session per check.** This is what keeps the
  "record changed" path out of reach. A step that resubmits the page shown N steps earlier (browser
  back plus resend) would produce both the "same save sent twice" and, with a second fetch of the same
  account saved in between, `Record changed by some one else. Please review`.
- **Alternate index reads.** The release reads CXACAIX by browsing CCXREF (`RecordFile.readByAlternateKey`),
  so the checks assert `READ-NEXT CCXREF` for the cross-reference read.
- **Signed numbers in records.** Check 54 expects `02345678901B` in the rewritten account: twelve digits
  with the sign in the last one (`B` is +2), as the sample data store amounts (`{` is +0).
