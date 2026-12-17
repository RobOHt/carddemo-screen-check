# COTRN00C (transaction list): coverage notes

Source: `docs/programs/COTRN00C/README.md` at `d4c99a6`. 42 checks, run on instance C
(`http://127.0.0.1:18083`, clock 2026-12-17): 40 match, 2 differ. Both differences are genuine
(see the end); no check had to be corrected against the Java.

Sample data used: the list's first page is transactions 1 to 10 of the file (`0000000000683580` to
`0000000021711604`), page 2 starts at `0000000025430891`; the file ends with `0000000957864065`
(tenth from last), `0000000992103545` and `0000000996722787`.

## Covered

| Section of the notes | Rule | Checks |
|---|---|---|
| URL and access | Opening the address: page 1 from the first transaction | COTRN00C-01 |
| URL and access | Any signed-on session; an administrator gets the same list | COTRN00C-02 |
| URL and access | Nobody signed on: redirect to the sign-on screen | COTRN00C-03 |
| URL and access | Main menu option 6: page 1 from the first transaction | COTRN00C-04 |
| URL and access | From the view with F3: page 1, not the page that was left | COTRN00C-05 |
| URL and access | From the view with F5: the first transaction is read and not shown | COTRN00C-06 (x-ray shows the read of `0000000000683580`) |
| Keys | Buttons for Enter, F3, F7 and F8 | COTRN00C-07 |
| Keys | Enter opens the transaction of the first row marked S | COTRN00C-10 |
| Keys | Enter otherwise lists page 1 from the search id, or from the first transaction | COTRN00C-15, COTRN00C-16 |
| Keys | F3 to the main menu, nothing typed read | COTRN00C-23 |
| Keys | F7 shows the ten before the page; refused on page 1; the search id stays as typed | COTRN00C-27, COTRN00C-28 |
| Keys | F8 shows the transactions after the page and blanks the search id | COTRN00C-24, COTRN00C-42 (differs) |
| Keys | Every other key: the page as it was, with the invalid-key message | COTRN00C-33 |
| Keys | Pages numbered from where the list started | COTRN00C-16 |
| Keys | A mark stays in its row when the page turns | COTRN00C-25 (F8), COTRN00C-39 (F7) |
| Fields and validation | Search id and selections open, also beside empty rows; cursor in the search id in every answer | COTRN00C-08, COTRN00C-30; cursor also asserted in 12, 17, 24, 27, 33 |
| Fields and validation | Every message is an error | message kind asserted in 12, 17, 21, 27, 29, 30, 31, 33 |
| Fields and validation | First marked row decides; S or s opens it before the search id is looked at | COTRN00C-11, COTRN00C-13 |
| Fields and validation | Another character refused, list read from the top, mark stays | COTRN00C-12, COTRN00C-41 (differs) |
| Fields and validation | A mark beside an empty row is ignored | COTRN00C-14 |
| Fields and validation | Search id: empty or exactly sixteen digits (no zero fill, no sign); refused, page stays | COTRN00C-17, COTRN00C-18 |
| Fields and validation | After that refusal the page count starts again: F7 refused, next F8 shows page 1 | COTRN00C-19, COTRN00C-20 |
| Fields and validation | The list starts at the first id equal or greater | COTRN00C-16 |
| Fields and validation | No such id: the page stays, `You are at the top of the page...`, the conversation ends | COTRN00C-21, COTRN00C-22 |
| Fields and validation | F7 only above page 1 | COTRN00C-27, COTRN00C-19 |
| Fields and validation | F8 only after a full page with a transaction after it, or after F7 | COTRN00C-31, COTRN00C-32 |
| Fields and validation | Paging meets the end or the beginning of the file: the page with the message | COTRN00C-29, COTRN00C-30, COTRN00C-31 |
| Fields and validation | A row: id, date `MM/DD/YY`, 26 characters of description, signed amount, eight-digit page number | COTRN00C-09 |
| Fields and validation | The date from the characters stored, unchecked | COTRN00C-36 (`0000-02-31` stored through Transaction Add, shown `02/31/00`) |
| Fields and validation | The amount without its ninth integer digit | COTRN00C-37 (123,456,789.00 made through Account Update and Bill Payment, shown `+23456789.00`) |
| Reads and writes | A browse of TRANSACT by id, up to twelve reads a page, nothing written | COTRN00C-01, COTRN00C-38 (x-ray), `writesNothing` in 01, 15, 17, 21, 23, 33, 38 |
| Known differences | A selection opens the transaction the submitted page showed in that row | COTRN00C-26 |
| Known differences | A request that does not bring back a page of the list is an arrival: page 1 | COTRN00C-40 |
| Known differences | The conversation that ends: the same page, the next request goes to the sign-on screen | COTRN00C-21, COTRN00C-22 |
| Known differences | Clear: the invalid-key message on an empty page | COTRN00C-34 |
| Known differences | A value longer than the field is cut to its length | COTRN00C-35 |

By hand, from `out-C/results.json`: every record-store request made by the list's checks is on
TRANSACT, and none changes a record.

## Skipped

- "Any read: The file answered anything else ... `Unable to lookup transaction...`": needs a file
  that fails mid-request.
- "No such id, or an empty file": the empty-file half; no screen deletes transactions.
- "The page number and the four columns are protected": they are display elements, not inputs, so
  the runner's `protected` expectation (which reads inputs) cannot be asked; that they are not
  inputs at all shows in every result.
- "values sent for protected fields are ignored": the runner's `force` step sets only inputs that
  are on the page, and these fields are not inputs, so no value can be sent for them.
- "two tabs each page and select on their own": needs two pages at once; the runner drives one.
- PA1 and PA2: only Clear is checked; the three take the same path
  (`FunctionKey.bringsBackNoFields`).

## Differences

### COTRN00C-42: F8 after F7 on a short last page shows a page from the start of the file

- Rule: "F8 (`Forward`): Shows the transactions after the last one of the page and blanks the
  search id." and "F8: The last listing filled ten rows and found a transaction after them; or F7
  was pressed since."
- Steps: sign on as USER0001; open `/transactions` (page 1, transactions 1 to 10); type the search
  id `0000000992103545`; Enter (rows `0000000992103545` and `0000000996722787`, `You have reached
  the bottom of the page...`); F7 (`You are already at the top of the page...`); F8.
- The notes: F8 reads after the last transaction of the page, `0000000996722787`, the last of the
  file, so the listing meets the end of the file (`You have reached the bottom of the page...`).
- The Java: page `00000002` with transactions 11 to 20 (`0000000025430891` first), no message. The
  x-ray shows the F8 browse reading `0000000021711604`, row 10 of the very first listing, then the
  ten after it.
- Why: `aws-carddemo-web/src/main/java/carddemo/web/transactionlist/TransactionList.java` lines
  453-454 set the position's last id only when row 10 is filled, so the two-row page keeps the
  last id of the earlier full page (the Javadoc at line 165: "a last id stays when row 10 is not
  filled"); line 306 assumes more pages even when F7 is refused; line 323 starts F8 from that
  stale last id. The notes describe F8 without this.

### COTRN00C-41: the refusal of a selection is replaced by the paging message

- Rule: "Any other character beside a transaction is refused; the list is read from the top all
  the same and the mark stays." Message `Invalid selection. Valid value is S`.
- Steps: sign on as USER0001; open `/transactions`; type `X` beside row 1 and the search id
  `0000000992103545`; Enter.
- The notes: the answer is `Invalid selection. Valid value is S`; they name no message that
  replaces it.
- The Java: `You have reached the bottom of the page...`, rows `0000000992103545` and
  `0000000996722787` (the list is read from the search id), the mark `X` kept.
- Why: `TransactionList.java` line 270 sets the refusal, then the listing's `checkReadForward`
  replaces the message at line 520 when the read meets the end of the file; the class comment
  (lines 35-37) says the last showing is what the user sees. The user list's notes say exactly
  this for that screen (`docs/programs/COUSR00C/README.md`: "Only the last message of an answer is
  seen, so the bottom message replaces the refusal of a selection unless an eleventh user follows
  the page."); the transaction list's notes do not.

## Runner capabilities that would help

- An expectation that a request was not made, or that exactly one write happened (the rules
  "nothing is listed" and "the end of the browse" can only be read off the x-ray by hand).
- A way to send a value for a display-only field (a raw form field), for "values sent for
  protected fields are ignored".
