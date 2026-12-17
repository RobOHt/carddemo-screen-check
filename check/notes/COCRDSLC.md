# COCRDSLC (credit card view): coverage notes

Source: `docs/programs/COCRDSLC/README.md` at `d4c99a6`. Checks: `cases/COCRDSLC.ts`, run against
instance B (`http://127.0.0.1:18082`, clock fixed at 2026-12-17T15:00:00Z), results in
`out-B/results.json`. 30 checks, all matching the notes.

Sample card used: `0923877193247330` of account `00000000002`, stored name `Enrico Rosenbaum`,
expiry date `2024-08-11`, status `Y`; it is row 3 of the card list's first page.

## Covered

| Section of the notes | Rule | Checks |
|---|---|---|
| URL and access | `/cards/view` open to anyone; with nobody signed on the empty screen with its prompt | COCRDSLC-01 |
| URL and access | From the main menu (option 4) or a signed-on user opening the address: both numbers empty and open, whatever an earlier screen carried | COCRDSLC-02, COCRDSLC-03, COCRDSLC-04 |
| URL and access | From the card list with S: the card read at once and shown; both numbers protected for the whole conversation | COCRDSLC-05, COCRDSLC-06 |
| Keys | Enter checks both numbers and, when both pass, reads the card and shows it | COCRDSLC-08 |
| Keys | F3, F15: to the program that opened the view (main menu or card list), the main menu when none is named; the fields are not read | COCRDSLC-10, COCRDSLC-11, COCRDSLC-12, COCRDSLC-13 |
| Keys | F3: the user goes on as a regular user; an administrator loses the administrators' screens | COCRDSLC-14 |
| Keys | Every other key is Enter; no invalid-key message | COCRDSLC-15 |
| Keys | Buttons for Enter and F3 only | COCRDSLC-01 |
| Fields and validation | Only the two numbers can be typed into | COCRDSLC-01, COCRDSLC-02 |
| Fields and validation | Both numbers: at least one supplied (`No input received`) | COCRDSLC-17 |
| Fields and validation | Account number supplied: not empty, a lone `*`, zeros (also fewer than eleven) | COCRDSLC-18, COCRDSLC-19, COCRDSLC-20 |
| Fields and validation | Account number: eleven digits; a number typed short is refused (nothing filled or moved) | COCRDSLC-21, COCRDSLC-22 |
| Fields and validation | Card number supplied; sixteen digits | COCRDSLC-24, COCRDSLC-25 |
| Fields and validation | The account number is checked first and its message stays; a fault of the card number is still marked | COCRDSLC-26 |
| Fields and validation | The read: a card with this number exists, both numbers marked otherwise | COCRDSLC-27 |
| Fields and validation | All messages are errors | `messageKind` in COCRDSLC-17, -18, -21, -27 |
| Fields and validation | Not supplied comes back as a marked `*`, refused as not numeric comes back empty, valid shown again; a second Enter can give another message | COCRDSLC-17, COCRDSLC-18, COCRDSLC-21, COCRDSLC-25, COCRDSLC-28 |
| Fields and validation | Cursor in the account number, or the card number when only that is at fault | COCRDSLC-01, COCRDSLC-08, COCRDSLC-18, COCRDSLC-24, COCRDSLC-25 |
| Fields and validation | Information line `   Displaying requested details` with a card, `Please enter Account and Card Number` without | COCRDSLC-01, COCRDSLC-05, COCRDSLC-08, COCRDSLC-18, COCRDSLC-27 |
| Fields and validation | The card is on the screen for one answer: each key looks it up again | COCRDSLC-06, COCRDSLC-09 |
| Reads and writes | One read of `CARDDAT` by the full card number, per Enter with two valid numbers and on arrival from the list | COCRDSLC-05, COCRDSLC-08, COCRDSLC-27 (`NOT-FOUND`) |
| Reads and writes | The account number takes no part in the read and is not compared with the card's | COCRDSLC-29 |
| Reads and writes | Shown: name and status as stored (mixed case), characters 6 to 7 and 1 to 4 of the expiry date | COCRDSLC-05, COCRDSLC-08 |
| Reads and writes | Nothing is written | `writesNothing` in COCRDSLC-01, -05, -06, -08, -09, -10, -16, -17, -21, -27 |
| Known differences | The protected numbers of a card from the list are taken from the page's sealed state, never from the request | COCRDSLC-07 |
| Known differences | A non-digit compared with zero is refused with the field's message (default build option) | COCRDSLC-23 |
| Known differences | Clear, PA1, PA2: Enter with two empty numbers | COCRDSLC-16 |
| Known differences | A request carrying more than a field holds is cut to its length | COCRDSLC-30 |

## Skipped

- "The read: The file answered anything else" (`File Error: READ ... on CARDDAT ...`): needs a card
  file that fails on read.
- "From the card list ... or its message": the card of a row can only be missing if it is deleted
  between the list and the view, and no screen deletes cards.
- "F3: the two numbers of the last Enter go along, each only if it passed": not observable; the
  main menu and the card list show nothing of the numbers they are handed (COCRDLIC-04 checks the
  list ignores them as filters).
- Known difference "Sessions", the part about two tabs each returning to their own caller: a check
  has one page.
- Known difference "compared as a decimal the task ends in `ABEND-ROUTINE`": only with
  `carddemo.numeric.invalid-digit=program-check`; instance B is started without it.
- Known difference "A character with no place in the one byte a position holds is received as
  `?`": not observable here; a `?` is refused like any other non-digit, with the same message and
  the same empty field.
- "A function key pressed without a modifier posts the form": the runner has no keyboard step.

## Differences

None.

## Evidence read from the x-ray (the runner cannot assert an absence of reads)

- COCRDSLC-10: F3 is a POST with no request, followed by the GET of `/menu`; the typed (refused)
  account number was not read.
- COCRDSLC-16, COCRDSLC-17, COCRDSLC-21: no `CARDDAT` read when a number is missing or refused.

## Runner capabilities missing

- No expectation that a key press made no read; see the evidence above.
- No keyboard step for the function-key handling of `js/keys.js`.
