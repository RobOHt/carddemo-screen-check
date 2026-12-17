# COCRDUPC (credit card update): coverage notes

Source: `docs/programs/COCRDUPC/README.md` at `d4c99a6`. Checks: `cases/COCRDUPC.ts`, run against
instance B (`http://127.0.0.1:18082`, clock fixed at 2026-12-17T15:00:00Z), results in
`out-B/results.json`. 54 checks, all matching the notes.

Sample cards used: `0923877193247330` of account `00000000002` (name `Enrico Rosenbaum`, expiry
`2024-08-11`, status `Y`, CVV `028`; row 3 of the card list's first page); `7058267261837752` of
account `00000000043` (expires on the 29th); `7026637615032277` of account `00000000031`
(embossed `Lucious O'Connell`, with an apostrophe). Unless a check says otherwise it opens
`/cards/update` with nobody signed on.

## Covered

| Section of the notes | Rule | Checks |
|---|---|---|
| URL and access | `/cards/update` open to anyone; with nobody signed on it asks for the two numbers, and a card can be looked up, changed and saved | COCRDUPC-01, COCRDUPC-34 |
| URL and access | From the main menu (option 5) or a signed-on user opening the address: both numbers empty and open, whatever this screen showed before | COCRDUPC-02, COCRDUPC-03, COCRDUPC-04 |
| URL and access | From the card list with U: the card read at once and shown for editing | COCRDUPC-05 |
| Keys | Enter while asking: checks the numbers and reads the card | COCRDUPC-06 |
| Keys | Enter on a shown card: compares the four fields, checks them if anything differs, validates | COCRDUPC-15 to COCRDUPC-32 |
| Keys | Enter on the validated page: the same page again | COCRDUPC-33 |
| Keys | F5, F17 on the validated page: reads the card again and rewrites it; anywhere else an Enter | COCRDUPC-34, COCRDUPC-37, COCRDUPC-38 |
| Keys | F12, F24 once a card was fetched: reads it again, shows it as on file, drops what was typed; while asking, an Enter | COCRDUPC-43, COCRDUPC-44, COCRDUPC-45, COCRDUPC-46 |
| Keys | F3, F15: to the card list or main menu that opened the screen, the main menu when none; nothing read or saved | COCRDUPC-47, COCRDUPC-48, COCRDUPC-49 |
| Keys | F3: the user goes on as a regular user; an administrator loses the administrators' screens | COCRDUPC-50 |
| Keys | Every other key is Enter; no invalid-key message | COCRDUPC-51 |
| Keys | After a save the next key reads nothing and asks for the next card | COCRDUPC-39 (x-ray: no request) |
| Keys | After a save, when the card list was the last list visited, the next key returns to the caller, and the card list takes it as its own | COCRDUPC-40 (caller the card list, F7 answered on its first page), COCRDUPC-41 (caller the main menu, list visited before) |
| Keys | Buttons for Enter, F3, F5 and F12 in every state | COCRDUPC-01, COCRDUPC-06, COCRDUPC-16, COCRDUPC-32, COCRDUPC-34 |
| Fields and validation | The states of the page: what is open and the information line (asking, card shown, change refused, change validated, saved) | COCRDUPC-01, COCRDUPC-06, COCRDUPC-16, COCRDUPC-32, COCRDUPC-34 |
| Fields and validation | The day of the expiry date is never in the page | COCRDUPC-06 (`EXPDAY` empty) |
| Fields and validation | The second key line `F5=Save F12=Cancel` only on the validated page | COCRDUPC-01, COCRDUPC-06, COCRDUPC-32, COCRDUPC-33, COCRDUPC-44 |
| Fields and validation | Both numbers: at least one supplied | COCRDUPC-07 |
| Fields and validation | Account number supplied (zeros are none); eleven digits | COCRDUPC-08, COCRDUPC-09 |
| Fields and validation | Card number supplied; sixteen digits | COCRDUPC-10, COCRDUPC-11 |
| Fields and validation | The read: the card exists, both numbers marked otherwise | COCRDUPC-13 |
| Fields and validation | Something differs from the card as fetched, the case of letters aside (`No change detected ...`) | COCRDUPC-15 |
| Fields and validation | Name supplied (not empty, not zeros) | COCRDUPC-16, COCRDUPC-17 |
| Fields and validation | Name: letters A to Z in either case and spaces only | COCRDUPC-18, COCRDUPC-34 (mixed case accepted) |
| Fields and validation | Status `Y` or `N` in upper case | COCRDUPC-19 |
| Fields and validation | Month 1 to 12; year 1950 to 2099 | COCRDUPC-20, COCRDUPC-22, COCRDUPC-29 (1950 accepted) |
| Fields and validation | All messages are errors and last for one answer | `messageKind` in COCRDUPC-07, -08, -13, -15, -16; COCRDUPC-27 |
| Fields and validation | Account before card, then name, status, month, year: the first failure gives the message, every failure is marked, a missing value comes back as a marked `*` | COCRDUPC-07, COCRDUPC-12, COCRDUPC-16, COCRDUPC-24, COCRDUPC-25 |
| Fields and validation | The two numbers padded with nothing: a number typed short is refused | COCRDUPC-09, COCRDUPC-11 |
| Fields and validation | Month and year filled with zeros from the left: `9` is `09`, `26` is `0026` and refused | COCRDUPC-21, COCRDUPC-23 |
| Fields and validation | The date as a whole is not checked: a past date, or a month without the card's day, is accepted | COCRDUPC-28 (saved as `2025-02-29`), COCRDUPC-29 |
| Fields and validation | A name on file the rule refuses blocks every change until it is retyped | COCRDUPC-30, COCRDUPC-31 |
| Reads and writes | One read of `CARDDAT` by the full card number on Enter, on arrival from the list, on F12, and again for update on F5 | COCRDUPC-05, COCRDUPC-06, COCRDUPC-43, COCRDUPC-34 |
| Reads and writes | The account number takes no part in the read | COCRDUPC-14 |
| Reads and writes | The name shown in upper case | COCRDUPC-05, COCRDUPC-06 |
| Reads and writes | F5 rewrites the card number, the page's account number (moving the card), the name as received, `year-month-day` with the card's day, the status; the CVV as two spaces and a zero | COCRDUPC-34, COCRDUPC-35, COCRDUPC-36 |
| Reads and writes | Nothing written otherwise | `writesNothing` in COCRDUPC-01, -05, -06, -07, -09, -13, -15, -16, -30, -32, -33, -38, -39, -40, -41, -43, -44, -45, -47, -48, -52, -53 |
| Known differences | Protected fields are taken from the page's sealed state, never from the request | COCRDUPC-42 |
| Known differences | The confirmation of a save: the message line empty, marked as a success | COCRDUPC-34 |
| Known differences | A non-digit compared as a number is refused with the field's message (default build option) | COCRDUPC-26 |
| Known differences | Clear, PA1, PA2: Enter with every field empty | COCRDUPC-52, COCRDUPC-53 |
| Known differences | A request carrying more than a field holds is cut to its length | COCRDUPC-54 |

The saves in COCRDUPC-34 to -36 were checked in the x-ray record: for example COCRDUPC-34 writes
`0923877193247330` `00000000002` `  0` `John Doe` (as typed) `2030-12-11` `N`, and the record
before was `...00000000002028Enrico Rosenbaum ... 2024-08-11Y`.

## Skipped

- "The read: The file answered anything else" (`File Error: READ ... on CARDDAT ...`): needs a card
  file that fails on read.
- "From the card list ... or its message is": the card of a row can only be missing if it is
  deleted between the list and the update, and no screen deletes cards.
- "The save: The card can be read for update by its number" (`Could not lock record for update`):
  the card number is protected and taken from the sealed page, so it always matches the card
  fetched, and no screen deletes a card in between.
- "The save: Its CVV, name, expiry date and status are as fetched" (`Record changed by some one
  else. Please review`): needs a second page changing the card between Enter and F5; a check has
  one page.
- "The save: The rewrite is accepted" (`Update of record failed`) and the "Save failed" state with
  its information line `Changes unsuccessful. Please try again`: needs a rewrite the record store
  refuses.
- "F3: The account and card number of the conversation go along, unless the card list was the last
  list visited": not observable; the card list and the main menu show nothing of the numbers they
  are handed.
- "The day of the expiry date (EXPDAY) is hidden and protected in every state": the runner reads
  the element's text, which is empty (COCRDUPC-06); it does not report the `hidden` attribute of a
  display field, so "hidden" itself is not asserted.
- Known difference "The unused end of the record": every sample card has spaces there, so leaving
  them as the record had them cannot be told from writing spaces.
- Known difference "compared as a number ... ends the task in `ABEND-ROUTINE`": only with
  `carddemo.numeric.invalid-digit=program-check`; instance B is started without it.
- Known difference "A character with no place in the one byte a position holds is received as
  `?`": not observable; a `?` is refused like any other character the rules refuse.
- Known difference "Sessions", two tabs each keeping their own card and caller: a check has one
  page.
- "A function key pressed without a modifier posts the form": the runner has no keyboard step.

## Differences

None.

## Evidence read from the x-ray (the runner cannot assert an absence of reads)

- COCRDUPC-39: the key after a save is a POST with no request ("reads nothing").
- COCRDUPC-47: F3 on the validated page is a POST with no request, then the GET of `/menu`
  ("Nothing is read or saved").
- COCRDUPC-34: F5 makes only `CARDDAT` requests (the read for update, the stand-in's read of the
  record it replaces, and the `REWRITE`), "No other file is read or written".

## Runner capabilities missing

- No expectation that a key press made no read, or only the requests listed; see the evidence
  above.
- No report of the `hidden` attribute of a display field (`EXPDAY`).
- One page per check, so the save outcomes that need someone else to change the card in between
  cannot be produced.
- No keyboard step for the function-key handling of `js/keys.js`.
