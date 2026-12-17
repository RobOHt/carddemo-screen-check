# COADM01C (admin menu): checks and findings

Source: `docs/programs/COADM01C/README.md` of aws-carddemo-imogen. Checks: `check/cases/COADM01C.ts`.
Run against `http://127.0.0.1:18081` (clock 2026-12-17T15:00:00Z): **36 checks, 36 match, 0 differ.**

## Rules covered

| Rule (section) | Checks |
|---|---|
| Asked for with nobody signed on: redirect to the sign-on screen, nothing handed over (URL and access) | 01 |
| Reached from sign-on by a user whose type is A; every arrival is the fresh menu: no message, option empty, cursor in it; header CA00 and date (URL and access, Fields) | 02 |
| Option lines of the form `01. User List (Security)`, the seventh to twelfth empty (Fields) | 03 |
| OPTION is the only open field; Enter and F3 carry their names from the map in the key line (Fields, Keys) | 04 |
| Who may open it: a signed-on user who is not an administrator is redirected to the fresh main menu, nothing of this menu runs (Known differences) | 05 |
| Reached by opening the address, fresh even after a message (URL and access) | 06 |
| Whatever the request carries is ignored (URL and access) | 07 |
| From F3 of the user list and of User Add (URL and access) | 08, 09 |
| From F12 of User Update and User Delete (URL and access) | 10, 11 |
| From F3 of User Update and User Delete when opened from this menu (URL and access) | 12, 13 |
| Options 1 to 4 transfer to COUSR00C `/admin/users`, COUSR01C `/admin/users/add`, COUSR02C `/admin/users/update`, COUSR03C `/admin/users/delete` (Fields) | 14, 15, 16, 17 |
| Options 5 and 6: `This option is not installed ...`, green, not an error (Fields) | 18, 19 |
| After `This option is not installed ...` the next key shows the fresh menu: an option typed is not taken, F3 does not leave (Fields) | 20, 21 |
| Empty, letters, signs and marks (`A`, `-1`, `4,`) refused and shown as received; never marked in error (Fields) | 22, 23, 24, 25 |
| `0`, `00` and spaces refused and shown as `00` (Fields) | 26, 27 |
| `07` to `99` refused as typed (Fields) | 28, 29 |
| A redisplayed option left untouched gets the same answer again (Fields) | 29 |
| A longer value is cut to two (Fields) | 30 |
| F3: sign-on screen's first page with nothing handed over, not the sign-off text (Keys) | 31 |
| F3 ends the session (Keys) | 32 |
| F1, F2, F4 to F24: `Invalid key pressed. Please see below...`, option shown as received (`1` as `01`); the page has a button for every key (Keys) | 33 (F5), 34 (F12) |
| Clear: the same answer with the option field empty (Known differences) | 35 |
| A page that does not come back intact gets the fresh menu (Known differences: Sessions) | 36 |
| Reads and writes: nothing, not even the user file (Reads and writes) | writesNothing in 05, 12, 14 to 18, 22, 31, 33 |

`This option is not installed ...` is described as "green, not an error"; the checks expect the page
to mark it `data-message-kind="success"`, the page's kind for a green message.

## Rules skipped

| Rule | Why |
|---|---|
| The second source of `This option is not installed ...`: a program name beginning with `DUMMY` | The notes say the option table never reaches it. |
| The text of option lines 2 to 6 | The notes give only the form of line 1 (`01. User List (Security)`); lines 2 to 6 are not asserted. |
| A request that names no key, or a key the application does not know | The runner's `press` names only real keys; it cannot send such a request. |
| A function key pressed without a modifier posts the form | The runner clicks the key's button; it does not use the keyboard handler. |
| The alarm | Nothing to observe. |
| Two tabs are independent | A check drives one page in one browser context. |
| Time `HH:MM:SS` in the header | Only the format is documented. |

## Genuine differences

None.

## Notes on the checks

- PA1 and PA2 are not run separately: they are the same rule as Clear (check 35).
- "It does not read the user file either": the runner can only assert `writesNothing`. In
  `out-A/results.json` none of the 199 exchanges with `/menu` or `/admin` made a record store request.
- Checks 08 to 13 pass through the user screens: the step log shows COUSR00C, COUSR01C, COUSR02C and
  COUSR03C before the key that returns, so a fresh menu is not the result of the transfer failing.
