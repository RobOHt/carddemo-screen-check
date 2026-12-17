# COCRDLIC (credit card list): coverage notes

Source: `docs/programs/COCRDLIC/README.md` at `d4c99a6`. Checks: `cases/COCRDLIC.ts`, run against
instance B (`http://127.0.0.1:18082`, clock fixed at 2026-12-17T15:00:00Z), results in
`out-B/results.json`. 47 checks: 46 match the notes, 1 differs (a genuine difference, below).

Sample data used: 50 cards, one per account, seven to a page in card-number order, so page 1 is
cards 1 to 7 (`0500024453765740` of account 50 first), page 2 cards 8 to 14 (`1561409106491600`
first), page 3 starts with card 15 (`3766281984155154`) and page 8 holds card 50
(`9805583408996588`, account 40) alone.

## Covered

| Section of the notes | Rule | Checks |
|---|---|---|
| URL and access | `/cards` for anyone, no sign-on; the first page with empty filters | COCRDLIC-01 |
| URL and access | A signed-on user opening the address arrives as from the main menu | COCRDLIC-02 |
| URL and access | Reached from the main menu, option 3 | COCRDLIC-03 |
| URL and access | Reached from the card view and the card update, which return here; handed numbers are not used as filters | COCRDLIC-04, COCRDLIC-05 |
| Keys | An administrator stays one while the list is only shown | COCRDLIC-06 |
| Keys | Each of the three transfers (F3, S, U) makes the user a regular user | COCRDLIC-07, COCRDLIC-08, COCRDLIC-09 |
| Keys | Enter with S opens the card view, with U the card update, handed the row as shown, without a new read | COCRDLIC-10, COCRDLIC-11 (x-ray: the POST to `/cards` makes no request) |
| Keys | Enter otherwise checks the filters and lists again from the first card shown | COCRDLIC-12 |
| Keys | F3, F15: the main menu whatever was typed | COCRDLIC-13, COCRDLIC-14 |
| Keys | F8, F20: the next page; F7, F19: the previous page | COCRDLIC-15, COCRDLIC-16, COCRDLIC-17, COCRDLIC-19 |
| Keys | F7 on the first page: the page again with `NO PREVIOUS PAGES TO DISPLAY`, no information line | COCRDLIC-18, COCRDLIC-19 |
| Keys | F8 on the last page: the page again, from the second time on `NO MORE PAGES TO DISPLAY` | COCRDLIC-21, COCRDLIC-22, COCRDLIC-23 (differs) |
| Keys | Every other key is Enter; no invalid-key message | COCRDLIC-24, COCRDLIC-25 |
| Keys | Buttons for Enter, F3, F7 and F8 | COCRDLIC-01 |
| Fields and validation | Filters always open; a selection field only in a row that shows a card | COCRDLIC-01, COCRDLIC-20 |
| Fields and validation | Values taken as received: not padded, not right-aligned, not upper-cased | COCRDLIC-29, COCRDLIC-39 |
| Fields and validation | A filter shown again as received, a refused one in red | COCRDLIC-27, COCRDLIC-29, COCRDLIC-30, COCRDLIC-35 |
| Fields and validation | While a filter is refused no file is read, the rows stay, no row can be selected | COCRDLIC-29 (x-ray: no request), COCRDLIC-34 |
| Fields and validation | The information line `TYPE S FOR DETAIL, U TO UPDATE ANY RECORD`, absent when a filter is refused, nothing was found or a paging key had no page | COCRDLIC-01, COCRDLIC-18, COCRDLIC-22, COCRDLIC-29, COCRDLIC-34, COCRDLIC-36 |
| Fields and validation | All messages are errors | COCRDLIC-18, COCRDLIC-20, COCRDLIC-29, COCRDLIC-38 and others (`messageKind`) |
| Fields and validation | Account filter: empty, spaces or zeros of any length are no filter | COCRDLIC-28 |
| Fields and validation | Account filter: eleven digits; shorter, letters, signs, spaces among digits refused | COCRDLIC-29, COCRDLIC-30, COCRDLIC-31, COCRDLIC-32 |
| Fields and validation | Account filter lists only that account's cards | COCRDLIC-27 |
| Fields and validation | Card filter: sixteen digits; only that card listed | COCRDLIC-33, COCRDLIC-34 |
| Fields and validation | Both filters refused: both red, the account message | COCRDLIC-35 |
| Fields and validation | A card must match every filter: `NO RECORDS FOUND FOR THIS SEARCH CONDITION.` | COCRDLIC-36 |
| Fields and validation | The search runs from the first card shown, so a card before it is not found | COCRDLIC-37 |
| Fields and validation | Selection: S or U upper case; a space is no selection; other characters refused and marked (`INVALID ACTION CODE`) | COCRDLIC-38, COCRDLIC-39, COCRDLIC-41 |
| Fields and validation | One row only; every row with a code marked | COCRDLIC-42 |
| Fields and validation | A refused selection lists from the first card of the file and keeps the page number | COCRDLIC-43 |
| Fields and validation | The file ended on this page: `NO MORE RECORDS TO SHOW` | COCRDLIC-20, COCRDLIC-27 |
| Fields and validation | Paging back into the start of the file: the file error with 20 and 90, the cards read so far shown | COCRDLIC-44 |
| Fields and validation | Cursor: account filter; card filter when only that is refused; first refused selection of rows 2 to 7 (row 1 never) | COCRDLIC-01, COCRDLIC-34, COCRDLIC-38, COCRDLIC-40, COCRDLIC-42 |
| Reads and writes | A new browse of `CARDDAT` for every page, forward and backward | COCRDLIC-12, COCRDLIC-15, COCRDLIC-17 (x-ray `START-BEGIN`) |
| Reads and writes | A full page is followed by one more read | COCRDLIC-46 (the eighth card is read) |
| Reads and writes | With an account filter every card is still read | COCRDLIC-47 (the last card of the file is read) |
| Reads and writes | Writes nothing | `writesNothing` in COCRDLIC-01, -10, -11, -12, -13, -15, -17, -24, -29, -34, -44, -46, -47 |
| Known differences | Clear, PA1, PA2: Enter with no filter and no selection | COCRDLIC-26 |
| Known differences | A request carrying more than a field holds is cut to its length | COCRDLIC-45 |

The x-ray of the stand-in shows every browse as `START-BEGIN` plus one `READ-NEXT` run over all
keys (the snapshot of keys the release's `Browse` takes), then one `READ` per record the page reads.
So "one more read" and "every card is read" are asserted as `READ` requests of particular keys.

## Skipped

- "The page number has one digit: after page 9 it shows 1 again": the sample file has eight pages
  and no screen adds a card, so page 10 cannot be reached.
- "F3 ... handing over the filters that were valid": not observable. The main menu shows nothing
  of what it is handed, and the screens it opens (card view, card update) show empty numbers on
  arrival whatever they are handed (COCRDSLC-03, COCRDUPC-04 rely on exactly that).
- "A read of the file answered anything but a record or the end of the file" (other than paging
  into the start of the file): needs a card file that fails on read.
- Known difference "A list that cannot be read at all" (empty card file, start key after the last
  card, file that cannot be opened, the session ending with that page): none can be produced
  through the screens; the sample file is never empty and the start key always comes from a card
  shown.
- Known difference "Sessions": two tabs paging on their own needs two pages at once; a check has
  one page.
- "A function key pressed without a modifier posts the form": the runner presses a key by
  clicking its button; it has no step that sends a keyboard event (see below).

## Differences

### COCRDLIC-23: F8 pressed once on a last page reached with F8 already says `NO MORE PAGES TO DISPLAY`

- Rule (Keys): "F8, F20 | The next page. On the last page: the page again, and from the second
  time on `NO MORE PAGES TO DISPLAY`."
- Steps: open `/cards`, press F8 seven times (page 8, the last page, with `NO MORE RECORDS TO
  SHOW`), then press F8 once on page 8.
- The notes say: the first F8 pressed on the last page shows the page again; only from the second
  time on comes `NO MORE PAGES TO DISPLAY`.
- The Java shows page 8 with `NO MORE PAGES TO DISPLAY` and no information line on that first F8
  (results.json, COCRDLIC-23, last step: message `NO MORE PAGES TO DISPLAY`, `INFOMSG` empty).
  The F8 that landed on page 8 already counted as the first time.
- Where: `aws-carddemo-web/src/main/java/carddemo/web/cardlist/CardList.java` lines 536 to 542
  (`showMessages`): an F8 answered with a page that has no next page sets `lastPageAlreadyShown`
  (line 541), including the F8 that moved onto the last page, and the next F8 with that flag set
  gets `NO_MORE_PAGES` (line 537). The release's own screen test describes this behavior:
  `aws-carddemo-web/src/test/java/carddemo/screens/cocrdlic/CocrdlicKeysScreenTest.java`
  line 74, `f8OnTheLastPageSaysThereAreNoMorePages` (seven F8, then "F8 again on the last page
  ... answers 'NO MORE PAGES TO DISPLAY'").
- Assessment: the Java most likely follows the original. That screen test is one of those that,
  per `aws-carddemo-web/README.md` ("Where to look"), send the same keystrokes to the COBOL
  oracle and to the Java page and compare what each shows. The notes' sentence holds only when
  the last page was reached by another key: COCRDLIC-21 and COCRDLIC-22 show that case (one card
  filtered with Enter, then F8 shows the page again, the second F8 says `NO MORE PAGES TO
  DISPLAY`), and both match. The notes need "the F8 that reaches the last page counts as the
  first time".

## Evidence read from the x-ray (the runner cannot assert an absence of reads)

- COCRDLIC-10, COCRDLIC-11: the POST to `/cards` with S or U carries no request; the only
  `READ CARDDAT` belongs to the following GET of `/cards/view` or `/cards/update`.
- COCRDLIC-29, COCRDLIC-34: the POST with a refused filter carries no request at all.

## Runner capabilities missing

- No expectation that a key press made no read (or made only the requests listed). `files` only
  asserts requests that must be present and `writesNothing` only rules out writes. Worked around
  by reading the per-exchange x-ray in `out-B/results.json`, listed above.
- No step that presses a key on the keyboard (`page.keyboard.press('F8')`), so the documented
  "a function key pressed without a modifier posts the form" (handled by `js/keys.js`) is not
  checked.
