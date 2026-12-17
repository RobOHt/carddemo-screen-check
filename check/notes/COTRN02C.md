# COTRN02C (transaction add): coverage notes

Source: `docs/programs/COTRN02C/README.md` at `d4c99a6`. 56 checks, run on instance C
(`http://127.0.0.1:18083`, clock 2026-12-17): 55 match, 1 differs. The difference is genuine (see
the end); no check had to be corrected against the Java.

Sample data used: account `00000000002` has the one card `0923877193247330`, account
`00000000005` the card `6009619150674526`; the highest transaction id is `0000000996722787`
(Kilback LLC, 603.22, processing timestamp blank), so adds get `0000000996722788`, then
`...789`. The screen has 27 messages a browser can reach, which is why it has more checks than
the other screens.

## Covered

| Section of the notes | Rule | Checks |
|---|---|---|
| URL and access | Opening the address: the empty form, no message, nothing judged | COTRN02C-01 |
| URL and access | Any signed-on session; an administrator gets the form too | COTRN02C-02 |
| URL and access | Nobody signed on: redirect to the sign-on screen | COTRN02C-03 |
| URL and access | Main menu option 8; the key that brought the user is not a key of the form | COTRN02C-04 |
| Keys | Buttons for Enter, F3, F4 and F5 | COTRN02C-05 |
| Keys | Enter: one refusal per answer; with Y and nothing refused it adds, also on the first Enter | COTRN02C-40 |
| Keys | F3 to the caller (main menu), nothing judged | COTRN02C-44 |
| Keys | F4 blanks the fourteen fields and the message | COTRN02C-45 |
| Keys | F5 judges the account and card first | COTRN02C-46 |
| Keys | F5 puts the highest-id transaction, whatever its account, over the form and judges it as Enter | COTRN02C-47, COTRN02C-48 |
| Keys | F5 with Y already: a copy that passes is added at once | COTRN02C-49 |
| Keys | Every other key: the form as sent, with the invalid-key message | COTRN02C-50 |
| Fields and validation | All fourteen fields open in every answer; none hidden (every field shows its value) | COTRN02C-06, COTRN02C-37 |
| Fields and validation | Values as typed: no zero fill, no trimming, no upper-casing | COTRN02C-08, COTRN02C-42 |
| Fields and validation | The rules run in order, the first broken one answers, cursor in its field | COTRN02C-54, COTRN02C-55; cursor asserted in every refusal check |
| Fields and validation | Account or card filled | COTRN02C-07 |
| Fields and validation | Account: eleven digits | COTRN02C-08 |
| Fields and validation | Account: card not judged, replaced by the account's card | COTRN02C-09 |
| Fields and validation | Account: has a cross-reference (`Account ID NOT found...`) | COTRN02C-10 |
| Fields and validation | Card (account empty): sixteen digits | COTRN02C-11 |
| Fields and validation | Card: has a cross-reference, its account filled in; `Card Number NOT found...` | COTRN02C-12, COTRN02C-13 |
| Fields and validation | The eleven fields not empty, the first empty one named (all eleven messages) | COTRN02C-14 to COTRN02C-24 |
| Fields and validation | Type and category all digits; no table consulted | COTRN02C-25, COTRN02C-26, COTRN02C-27 |
| Fields and validation | Amount: sign, eight digits, point, two digits | COTRN02C-28 |
| Fields and validation | `-00000000.00` comes back as `+00000000.00` | COTRN02C-29, COTRN02C-56 (differs) |
| Fields and validation | Both dates written `YYYY-MM-DD` | COTRN02C-30, COTRN02C-31 |
| Fields and validation | Both dates a day of the calendar | COTRN02C-32, COTRN02C-33 |
| Fields and validation | Accepted: future dates, processing before origination, before 15 October 1582, the year 0000 | COTRN02C-34, COTRN02C-35 |
| Fields and validation | Merchant id all digits | COTRN02C-36 |
| Fields and validation | Confirmation empty, N: asks and keeps the form | COTRN02C-37, COTRN02C-38 |
| Fields and validation | Confirmation anything else refused | COTRN02C-39 |
| Fields and validation | Y or y adds; the form blanked, the green message with the id; the form stays open | COTRN02C-40, COTRN02C-43 |
| Reads and writes | CCXREF read by card number, or by account through the alternate index | COTRN02C-12, COTRN02C-13 (READ by key); COTRN02C-09, COTRN02C-10 (the stand-in scans CCXREF for the account) |
| Reads and writes | The highest TRANSACT id read, for F5 and for the next id (highest plus one) | COTRN02C-41, COTRN02C-43, COTRN02C-47, COTRN02C-48 |
| Reads and writes | One record written: id, fields as typed, the card of the cross-reference, the amount as a signed number, each timestamp its ten date characters and nothing else | COTRN02C-41, COTRN02C-42, COTRN02C-49 (`recordIncludes`) |
| Known differences | Clear: the invalid-key message on an empty form | COTRN02C-51 |
| Known differences | A value longer than its field is cut | COTRN02C-52 |
| Known differences | A character with no place in one byte is received as `?` | COTRN02C-53 |

By hand, from `out-C/results.json`: in every COTRN02C check the only clusters requested are CCXREF
and TRANSACT (the account, card and customer files are never read), and the only change is one
WRITE of TRANSACT per add (COTRN02C-40 to -43, -48, -49): no account balance changes.

## Skipped

- "with several cards or a failed read `Unable to lookup Acct in XREF AIX file...`": every sample
  account has one card and no screen adds a cross-reference; a failed read needs a failing file.
- "on a failed read `Unable to lookup Card # in XREF file...`": a failing file.
- "Refusals of the transaction file keep the fields: `Tran ID already exist...`, `Unable to Add
  Transaction...`, `Transaction ID NOT found...`, `Unable to lookup Transaction...`": need two
  terminals at once, a failing or empty file, or a highest id that is no number; none can be made
  through the screens.
- "The unused last 20 bytes are those of the record read for the id": every sample record holds
  blanks there, so the rule cannot be told apart from blanks.
- "Sending the same confirmed page twice adds two records": the runner cannot send an earlier page
  again.
- "Two users adding at once", "A highest id that is no number", "F5 on an empty file": two
  terminals, or data the screens cannot produce.
- PA1 and PA2: only Clear is checked; the three take the same path.
- A card number carried into the form by another screen (Java `TransactionAdd.showOnArrival`): no
  screen hands one over (only the two lists set a selection, and neither leads here), and the
  notes do not describe it.

## Differences

### COTRN02C-56: `-00000000.00` keeps its minus sign when a date format is refused

- Rule: "Amount (12): Exactly a sign, eight digits, a point, two digits, such as `+00000600.00`.
  `-00000000.00` comes back as `+00000000.00`."
- Steps: sign on as USER0001; open `/transactions/add`; type account `00000000002`, every field
  valid except the amount `-00000000.00` and the origination date `2026/12/17`; Enter.
- The notes: the answer is `Orig Date should be in format YYYY-MM-DD` (the next rule), and the
  amount comes back as `+00000000.00`; they give no condition.
- The Java: the right message, but the amount comes back `-00000000.00`. Probed further on the
  same instance: it also stays `-00000000.00` when an empty field is refused (empty Merchant Zip),
  and comes back `+00000000.00` once both dates are well formed, even when a later rule refuses
  (an impossible origination date, a merchant id with letters).
- Why: `aws-carddemo-web/src/main/java/carddemo/web/transactionadd/TransactionAdd.java`
  `amountAndDatesAreWellFormed` returns at line 267 (origination date format) or 270 before line
  272 rewrites the amount; its Javadoc (lines 225-226) says "Once both dates are well formed, the
  amount is rewritten in its field as a number". The notes leave out that condition.

## Runner capabilities that would help

- An expectation that a request was not made, or that exactly N records changed ("the account,
  card and customer files are not read", "nothing else is written" are read off the x-ray by
  hand).
- A step that sends the previous page again, for "Sending the same confirmed page twice adds two
  records".
