# COACTVWC (account view): checks and findings

Source: `docs/programs/COACTVWC/README.md` of aws-carddemo-imogen. Checks: `check/cases/COACTVWC.ts`.
Run against `http://127.0.0.1:18081` (clock 2026-12-17T15:00:00Z): **28 checks, 28 match, 0 differ.**

## Rules covered

| Rule (section) | Checks |
|---|---|
| `/accounts/view` for anyone, no sign-on asked; every arrival shows the empty screen, `Enter or update id of account to display` on the information line, cursor in the account number; header CAVW and date (URL and access) | 01 |
| ACCTSID is the only field that can be typed into, always with the cursor; the page has buttons for Enter and F3 (Fields, Keys) | 02 |
| Reached from the main menu, option 1 (URL and access) | 03 |
| Opening the address as a signed-on user, an administrator included (URL and access) | 04 |
| No file is read on arrival, whatever account number was handed over (URL and access) | 05 |
| Enter shows the account and its customer: amounts edited `+ZZZ,ZZZ,ZZZ.99`, SSN `nnn-nn-nnnn`, phones cut to thirteen, City from the third address line (Fields) | 06 |
| Reads the cross-reference (through CXACAIX), the account and the customer; writes nothing (Reads and writes) | 07, 18 |
| The ZIP code is cut to five characters; City shows the third address line (Fields) | 08 |
| Not supplied: empty, spaces or a lone `*`, message `No input received`, the field shows a red `*` (Fields) | 09, 10, 11 |
| Eleven digits, not all zero: a short number, letters, zeros, a space among the digits, a sign are refused with `Account Filter must  be a non-zero 11 digit number`; taken as received (not padded, not moved right, not upper-cased), shown as received and marked (Fields) | 12, 13, 14, 15, 16 |
| No card cross-reference: `Account:<number> not found in Cross ref file.  Resp:000000013  Reas:0000`, field marked, nothing else read or shown (Fields) | 17 |
| No account kept between keys: Enter on an untouched page reads again and repeats the answer (Fields) | 18 |
| Every message is an error and lasts one answer (Fields) | 19 (and messageKind in 09, 12, 17) |
| F3 goes to the main menu; with nobody signed on as a regular user without a user id (Keys) | 20 |
| F15 is F3 (Keys) | 21 |
| F3 does not look at the account number in the field (Keys) | 22 |
| After F3 the user goes on as a regular user, whoever signed on (Keys) | 23 |
| F1, F2, F4 to F14, F16 to F24 are Enter; no invalid-key message (Keys) | 24 (F7), 25 (F24) |
| Clear (PA1, PA2): answered as an account number not supplied, whatever the request carries (Known differences) | 26 |
| A post that does not bring back a page of this screen is an arrival (Known differences: Sessions) | 27 |
| A request with more than eleven characters is cut to the first eleven; a short value gets the program's own message (Known differences) | 28, 12 |

## Rules skipped

| Rule | Why |
|---|---|
| Account not in the account file: `Account:<number> not found in Acct Master file.Resp:000000013  Reas:0000`, customer still read | Every cross-reference of the sample data names one of the 50 existing accounts, and no screen writes the cross-reference file or removes an account. |
| Customer of the cross-reference not in the customer file: `CustId:<number> not found in customer master...` | Every cross-reference names an existing customer; no screen can change that (Account Update keeps the customer id closed). |
| Any other response of the three reads: `File Error: READ ... returned RESP ... ,RESP2 ...` | Needs a file that fails mid-request. |
| An account with more than one card: `File Error: READ     on CXACAIX   returned RESP 000000015 ,RESP2 000000140` | Each sample account has exactly one cross-reference, and no screen writes the cross-reference file. |
| The edit `+ZZZ,ZZZ,ZZZ.99` drops the tenth integer digit of the stored amount | No sample amount has ten integer digits, and no screen can store one: Account Update drops a tenth integer digit itself, as its own notes say (seen in the run: 1234567890.00 typed was rewritten as `02345678900{`, i.e. 234567890.00). A check for this was written first and then removed as unproducible. |
| The account could not be read but the customer was: customer beside blank account fields and zero amounts | Needs an account missing from ACCTDAT that has a cross-reference (see above). |
| The ends without a screen: abend data for stored amounts that are no numbers; `UNEXPECTED DATA SCENARIO` | No screen can store a non-numeric amount; the communication area travels sealed and cannot be put in an unknown state. |
| A key the application does not know is an Enter | The runner's `press` names only real keys. |
| F3 hands the menu the account number of the last valid Enter and the customer and card of the cross-reference read last | Not observable: the hand-over travels sealed, and every screen the menu leads to ignores handed numbers on arrival (Account Update, Card View and Card Update say so; checks COACTVWC-05 and COACTUPC-04 show it). |
| "Reads, in this order" | The runner cannot assert an order. The x-ray in `out-A/results.json` (e.g. COACTVWC-06) shows START-BEGIN and READ-NEXT of CCXREF, then READ ACCTDAT 00000000002, then READ CUSTDAT 000000002, in that order. |
| A function key pressed without a modifier posts the form | The runner clicks the key's button; it does not use the keyboard handler. |
| Two tabs each keep their own conversation | A check drives one page in one browser context. |

## Genuine differences

None.

## Notes on the checks

- The release reads the cross-reference by account (CXACAIX) by browsing CCXREF from its start
  (`RecordFile.readByAlternateKey`), so the x-ray shows `START-BEGIN` and `READ-NEXT` of CCXREF rather
  than a keyed READ; the checks assert `READ-NEXT CCXREF` for the cross-reference read.
- "Nothing else is read" (check 17) and "no file is read" on arrival (check 05) cannot be asserted by
  the runner, which only checks requests that were made. In `out-A/results.json` the x-ray of the last
  key of 17 shows only the CCXREF browse, and that of 05 shows no request at all.
- Expected display values come from the sample data decoded with the record layouts (account 2:
  balance +158.00, credit limit 6,130.00, cash limit 5,448.00; customer 000000002 Enrico April
  Rosenbaum). By the layout, the sample records hold `A000000000` where the file has `ACCT-ADDR-ZIP`
  and blanks in the group, so the group shows empty.
