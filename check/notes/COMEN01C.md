# COMEN01C (main menu): checks and findings

Source: `docs/programs/COMEN01C/README.md` of aws-carddemo-imogen. Checks: `check/cases/COMEN01C.ts`.
Run against `http://127.0.0.1:18081` (clock 2026-12-17T15:00:00Z): **44 checks, 44 match, 0 differ.**

## Rules covered

| Rule (section) | Checks |
|---|---|
| Asked for with nobody signed on: redirect to the sign-on screen, nothing handed over (URL and access) | 01 |
| Reached from sign-on by a user whose type is not A; every arrival is the fresh menu: no message, option empty, cursor in it (URL and access) | 02 |
| Header: transaction CM00, program, date MM/DD/YY (Fields) | 02 |
| An administrator who opens the address gets the menu too (URL and access) | 05 |
| A regular user who asks for an administration screen ends here with no message (URL and access) | 06, 07 |
| Reached by opening the address; fresh even after a message (URL and access) | 08 |
| Whatever the request carries is ignored (URL and access) | 09 |
| Reached from F3 (account and card screens also F15) of the screens it opens; the key that brought the user is not a key of the menu (URL and access) | 10, 11, 12 |
| Account and card screens run with nobody signed on; their exit hands the menu a regular user without a user id; the menu is shown and every option works (URL and access) | 13, 14, 15 |
| The page has buttons for Enter and F3; OPTION is the only open field (Keys, Fields) | 04 |
| Twelve option lines `01. Account View` ... `11. Pending Authorization View`, the twelfth empty (Fields) | 03 |
| F3: sign-on screen's first page with nothing handed over, not the sign-off text (Keys) | 16 |
| F3 ends the session (Keys) | 27 |
| Options 1 to 10 transfer to COACTVWC, COACTUPC, COCRDLIC, COCRDSLC, COCRDUPC, COTRN00C, COTRN01C, COTRN02C, CORPT00C, COBIL00C (Fields) | 17 to 26 |
| F1, F2, F4 to F24: `Invalid key pressed. Please see below...`, option shown as received (`6` comes back as `06`) (Keys) | 28, 29 |
| Clear, PA1, PA2: same answer with the option field empty (Known differences) | 30, 31 |
| Empty, letters, signs and marks (`A`, `1A`, `-1`, `1.`) refused and shown as received; never marked in error (Fields) | 32, 33, 34, 35, 36 |
| One character arrives moved right with a zero (`A` as `0A`, `6` as `06`) (Fields) | 28, 33 |
| `0`, `00` and spaces refused and shown as `00` (Fields) | 37, 38 |
| `12` to `99` refused as typed (Fields) | 39 |
| A redisplayed option left untouched gets the same answer again (Fields) | 40 |
| Option 11: `This option Pending Authorization View is not installed...` (Fields) | 41 |
| Enter reads up to the last non-space, moves it right, spaces to zeros (Fields) | 38, 42 |
| A longer value is cut to two (Fields) | 43 |
| Every message is an error on the message line (Fields) | messageKind in 28, 29, 30, 32, 37, 41 |
| Reads and writes: nothing (Reads and writes) | writesNothing in 09, 16, 17 to 26, 28, 32, 41 |
| A page that does not come back intact gets the fresh menu (Known differences: Sessions) | 44 |

## Rules skipped

| Rule | Why |
|---|---|
| `No access - Admin Only option... ` for a regular user choosing an administrators' option | The notes say the option table never produces it: all eleven options are for regular users. |
| `This option <name>is coming soon ...` (green) for a `DUMMY` program | Never produced: no option's program begins with `DUMMY`. |
| A request that names no key, or a key the application does not know | The runner's `press` names only real keys (the `Key` type); it cannot send a request without a key or with an unknown one. |
| A function key pressed without a modifier posts the form | The runner presses a key by clicking its button (or posting its name), not by the keyboard handler (`keys.js`). |
| The alarm (`CTRL=ALARM`), no sound on the page | Nothing to observe. |
| Two tabs are independent | A check drives one page in one browser context. |
| The target is handed the menu as the calling program and nothing else | The hand-over travels sealed; only its effect is visible, the target's F3 returning to the menu (checks 10 to 12). |
| Time `HH:MM:SS` in the header | The notes give only the format, no value to compare. |

## Genuine differences

None.

## Notes on the checks

- PA2 is not run separately: it is the same rule as Clear and PA1 (checks 30, 31).
- "Reads nothing": the runner can only assert that no record was changed (`writesNothing`), not that no
  read happened. In `out-A/results.json` the x-ray of every menu POST shows no record store request.
- Checks 13 to 15 start with nobody signed on; option 6 (Transaction List) and option 9 (Reports) need a
  signed-on session, so their opening proves the exit started one.
