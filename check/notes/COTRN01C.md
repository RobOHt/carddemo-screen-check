# COTRN01C (transaction view): coverage notes

Source: `docs/programs/COTRN01C/README.md` at `d4c99a6`. 28 checks, run on instance C
(`http://127.0.0.1:18083`, clock 2026-12-17): all 28 match the notes.

## Covered

| Section of the notes | Rule | Checks |
|---|---|---|
| URL and access | Opening the address: the empty view, no message, no id judged; cursor in the id field | COTRN01C-01 |
| URL and access | Any signed-on session; an administrator gets the view too | COTRN01C-02 |
| URL and access | Nobody signed on: the sign-on screen answers the key of the request (Enter: `Please enter User ID ...`) | COTRN01C-03 |
| URL and access | Main menu option 7: the empty view; the key that brought the user is not a key of the view | COTRN01C-04 |
| URL and access | From the list with S: the selected id put in the id field and looked up | COTRN01C-05 |
| Keys | Enter looks up the id and shows the transaction with no message | COTRN01C-06 |
| Keys | F3 to the caller: the main menu (opened from the menu or by address), the list (opened from the list); the id not read | COTRN01C-18, COTRN01C-19, COTRN01C-20 |
| Keys | F4 blanks the id, the transaction and the message; nothing looked up | COTRN01C-21 |
| Keys | F5 to the list, which starts again; the id is not handed over | COTRN01C-22 |
| Keys | Every other key: invalid-key message, the id as sent, no transaction | COTRN01C-23 |
| Keys | Buttons for Enter, F3, F4 and F5 | COTRN01C-25 |
| Fields and validation | The id field is open, also while a transaction is shown | COTRN01C-26 |
| Fields and validation | Not blank (empty or all spaces); nothing read | COTRN01C-12, COTRN01C-13 |
| Fields and validation | Looked up as typed: no zero fill, no numeric test, never the next higher id | COTRN01C-14, COTRN01C-15, COTRN01C-16 (x-ray shows the key as typed) |
| Fields and validation | All messages are errors; a found transaction has no message | message kind in 12, 13, 14, 23; empty message in 05, 06, 08 |
| Fields and validation | The transaction is shown for one answer; a refusal blanks the thirteen fields and keeps the id as sent | COTRN01C-17, COTRN01C-23, COTRN01C-21 |
| Fields and validation | What is shown: card in full, type, category in four digits, source, description, signed amount, first ten characters of each timestamp, merchant id in nine digits, name, city, ZIP | COTRN01C-05, COTRN01C-06, COTRN01C-08 |
| Fields and validation | The merchant name cut to 30 characters | COTRN01C-09 (`Buckridge, Fisher and Schroeder`) |
| Fields and validation | The amount without its ninth integer digit | COTRN01C-10 (123,456,789.00 made through Account Update and Bill Payment, shown `+23456789.00`) |
| Fields and validation | Timestamps as stored, unchecked; blanks in front of stored text kept | COTRN01C-11 (stored through Transaction Add: `0000-02-31`, two leading blanks) |
| Reads and writes | One TRANSACT read by the full id per Enter and on an arrival from the list; nothing written | COTRN01C-05, COTRN01C-07 (x-ray), `writesNothing` in 01, 05, 07, 12, 14, 18, 21, 23 |
| Known differences | Clear: the invalid-key message on an empty view | COTRN01C-24 |
| Known differences | An id sent longer than sixteen characters is cut | COTRN01C-27 |
| Known differences | A character with no place in one byte is received as `?` | COTRN01C-28 |

## Skipped

- "The read: The file answered anything else ... `Unable to lookup Transaction...`": needs a file
  that fails mid-request.
- "the first 60 characters of the description" and "the first 25 of the city": no sample
  transaction is longer, and no screen can store a longer one (Transaction Add's fields are 60 and
  25 long; Bill Payment writes fixed text).
- "no upper-casing, no trimming": not observable on their own, since every id on file is digits
  and a trimmed id would not be found either; the x-ray of COTRN01C-14, -15 and -28 shows the key
  used exactly as typed.
- "a record changed or deleted meanwhile is shown as it is now or reported not found": no screen
  changes or deletes a transaction.
- "a list the view was opened from gets its position back as it handed it over": not observable;
  on arrival the list reads ten rows from the start and replaces the whole position.
- "A function key pressed without a modifier posts the form": keyboard handling in `keys.js`; the
  runner presses a key by its button and has no keyboard step.
- "Opening the address the list redirected to looks the selected id up again": that address
  carries a sealed `?from=` value known only to the redirect; the runner has no reload step.
- "two tabs each return to their own caller", "a request that does not bring back a view page of
  this user": need two pages or two users at once.
- "The thirteen fields of the transaction are protected": display elements, not inputs; the
  runner's `protected` expectation reads inputs only.
- PA1 and PA2: only Clear is checked; the three take the same path.

## Differences

None.
