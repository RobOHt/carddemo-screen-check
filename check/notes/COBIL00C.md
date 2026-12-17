# COBIL00C (bill payment): coverage notes

Source: `docs/programs/COBIL00C/README.md` at `d4c99a6`. Checks: `cases/COBIL00C.ts`, run against
instance B (`http://127.0.0.1:18082`, clock fixed at 2026-12-17T15:00:00Z), results in
`out-B/results.json`. 28 checks, all matching the notes.

Sample data used: account `00000000002` owes 158.00 and its card is `0923877193247330`; account
`00000000003` owes 147.00, `00000000010` 159.00, `00000000001` 194.00, `00000000050` 492.00. The
highest transaction id on file is `0000000996722787`, so the first payment of a check gets
`0000000996722788`. No sample account owes nothing; checks that need a zero balance pay the
account first. Every check signs on as `USER0001` unless it says otherwise.

## Covered

| Section of the notes | Rule | Checks |
|---|---|---|
| URL and access | With nobody signed on: redirected to the sign-on screen | COBIL00C-01 |
| URL and access | For any signed-on session; no user type tested (an administrator too) | COBIL00C-02, COBIL00C-03 |
| URL and access | Whoever is signed on may look up and pay any account | COBIL00C-06, and every payment check (`USER0001` pays accounts 2 and 3) |
| URL and access | From the main menu (option 10) or by opening the address: the empty form, no message, cursor in the account number | COBIL00C-02, COBIL00C-04 |
| URL and access | The key that brought the user is not a key of the form; nothing the request carries is judged | COBIL00C-04, COBIL00C-05 |
| Keys | Buttons for Enter, F3 and F4 | COBIL00C-02 |
| Keys | F3: to the program that opened the form (the main menu); no field is read | COBIL00C-07 |
| Keys | F4: blanks the three fields and the message; nothing read or written | COBIL00C-08 (x-ray: no request) |
| Keys | Every other key: the form as sent with `Invalid key pressed. Please see below...`; nothing read or written | COBIL00C-09 (F5 with `Y` typed pays nothing; x-ray: no request) |
| Fields and validation | Account number and confirmation open in every answer | COBIL00C-02, COBIL00C-18, COBIL00C-19 |
| Fields and validation | Account number not blank, judged first whatever the confirmation holds | COBIL00C-11 |
| Fields and validation | `N` or `n` clears the form as F4 does, before any file is read | COBIL00C-12, COBIL00C-13 (x-ray: no request) |
| Fields and validation | Confirmation `Y`, `y`, `N`, `n` or blank, else `Invalid value. Valid values are (Y/N)...` | COBIL00C-14 |
| Fields and validation | An account with exactly this number: no zero fill, `1` is not account `00000000001` | COBIL00C-15 |
| Fields and validation | The number moved to a numeric key: ten digits are the account ending in 0, a final `A` reads as 1 | COBIL00C-15, COBIL00C-16, COBIL00C-17 |
| Fields and validation | Balance above zero, shown as `+9999999999.99`, else `You have nothing to pay...` | COBIL00C-18, COBIL00C-22, COBIL00C-23 |
| Fields and validation | Blank confirmation: the balance shown and `Confirm to make a bill payment...` | COBIL00C-18 |
| Fields and validation | `Y` or `y`: paid, fields blanked, `Payment successful.  Your Transaction ID is <id>.` in green | COBIL00C-19, COBIL00C-20 |
| Fields and validation | Nothing remembered: `Y` with the number on the first Enter pays at once; a number typed over a looked-up one pays that account; the amount is the balance on file | COBIL00C-20, COBIL00C-21 |
| Reads and writes | `ACCTDAT` read for update at each Enter that passes the first rules | COBIL00C-15 to COBIL00C-18, COBIL00C-22 |
| Reads and writes | A payment rewrites the account with the balance less the amount, every other field as read | COBIL00C-28 (the whole significant part of the record compared) |
| Reads and writes | The card number from the cross-reference by account (`CXACAIX`) | COBIL00C-27 |
| Reads and writes | `TRANSACT`: the highest id read, one record written under that id plus one | COBIL00C-25 |
| Reads and writes | The record: type `02`, category `0002`, source `POS TERM`, description `BILL PAYMENT - ONLINE`, the amount, merchant `999999999`, `BILL PAYMENT`, city and ZIP `N/A`, the card number, both timestamps the moment of the payment | COBIL00C-25, COBIL00C-26 |
| Reads and writes | Nothing written by any answer but a payment | `writesNothing` in COBIL00C-01, -02, -04, -05, -07 to -15, -18, -22, -23 |
| Known differences | Clear, PA1, PA2: the invalid-key message on an empty form | COBIL00C-10 |
| Known differences | Input longer than a field is cut to its length | COBIL00C-24 |

The x-ray shows the cross-reference read by account as `START-BEGIN` and one `READ-NEXT` run over
`CCXREF` (the stand-in has no alternate index; the release's `readByAlternateKey` passes over the
file). The payment record written in COBIL00C-26 is
`0000000996722788` `02` `0002` `POS TERM  ` `BILL PAYMENT - ONLINE`... `0000001580{` (158.00, a signed
amount with nine digits before the point) `999999999` `BILL PAYMENT`... `N/A`... `N/A       `
`0923877193247330` `2026-12-17 15:00:00.000000` `2026-12-17 15:00:00.000000`, then 20 spaces.

## Skipped

- "The read: The account file answered anything else" (`Unable to lookup Account...`): needs an
  account file that fails on read.
- "An account with no card cross-reference is paid all the same": every sample account has a
  cross-reference and no screen removes one.
- "A transaction write that is refused ... still rewrites the account", "A rewrite that is refused
  ... leaves the transaction written", "A highest transaction that cannot be read gives `Unable to
  lookup Transaction...`": each needs a file request the record store refuses.
- "`0000000000000001` on an empty file": the transaction file holds 300 sample records and no
  screen deletes transactions.
- "The amount field holds nine digits before the point; of a larger balance the first digit is
  dropped and that part stays owed": no balance of 1,000,000,000.00 or more can be produced
  through the screens. The sample balances are at most 843.00, only Account Update (`COACTUPC`)
  changes a balance, and it drops a tenth digit before the point (its notes say so). A probe
  typed `1000000158.00` into its Current Balance, validated and saved: the page showed
  `+        158.00` and the x-ray `REWRITE ACCTDAT 00000000002` record held `00000001580{`.
- Known differences "Sessions" (two tabs) and "Two users paying at once": a check has one page.
- Known differences "A highest transaction id that is no number", "A browse that does not start",
  "Bytes the source gives no value" (payment without a cross-reference; first transaction of an
  empty file): none of these states can be produced through the screens.
- Known difference "a value sent for the balance is ignored": the balance is a display field with
  no input on the page, and the runner's `force` step can only set an input the page has, so a
  request carrying `CURBAL` cannot be made.

## Differences

None.

## Evidence read from the x-ray (the runner cannot assert an absence of reads)

- COBIL00C-07 (F3), COBIL00C-08 (F4), COBIL00C-09 (F5), COBIL00C-10 (Clear), COBIL00C-11 (empty
  account number), COBIL00C-12 and COBIL00C-13 (`N`, `n`), COBIL00C-14 (invalid confirmation):
  each POST to `/bill-payment` carries no request at all.
- COBIL00C-05: the GET with values in its query carries no request.

## Runner capabilities missing

- No expectation that a key press made no read; see the evidence above.
- `force` cannot add a field the page does not have (needed for "a value sent for the balance is
  ignored").
- One page per check, so the two-tab and two-user rules cannot be run.
