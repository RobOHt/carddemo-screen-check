# COUSR01C (user add): checks and findings

Source: `docs/programs/COUSR01C/README.md` of aws-carddemo-imogen. Checks: `check/cases/COUSR01C.ts`.
Run against `http://127.0.0.1:18084` (container `swe19-carddemo-D`, clock 2026-12-17T15:00:00Z):
**31 checks, 30 match, 1 differs (genuine), 0 errors.** Every step's screen and x-ray exchanges are
in `check/out-D/results.json`.

Every check that writes asserts the exact 80-byte record from the x-ray: id 8, first name 20, last
name 20, password 8, type 1, each padded with spaces, then 23 spaces.

## Rules covered

| Rule (section) | Checks |
|---|---|
| Asked for with nobody signed on: redirect to sign-on, which answers the key of the request (URL and access) | 01 (Enter: `Please enter User ID ...`) |
| A signed-on user who is not an administrator is redirected to the main menu and adds nobody (URL and access) | 02 |
| For administrators only: a signed-on user whose stored type is `A` (URL and access) | 04, **31 differs** |
| Reached from the admin menu, option 2, and by opening the address (URL and access) | 03, 04 |
| Every arrival: the empty form, no message, cursor in the first name; whatever the request carries is ignored; the key that brought the user is not a key of the form (URL and access) | 03 (Enter from the menu is not taken as Enter on the form), 04, 29 |
| The page has buttons for Enter, F3 and F4; the legend reads `F12=Exit` (Keys) | 05 |
| Enter checks the five fields and, when none is blank, writes the user (Keys) | 06 |
| F3: to the admin menu whatever was typed; nothing checked or written (Keys) | 20 |
| F4: blanks the five fields, no message; nothing written before is undone (Keys) | 21, 22 (the user added before F4 is still on the user list) |
| Every other key, F12 included: the form as it came in with `Invalid key pressed. Please see below...` (Keys) | 23 (F5), 24 (F12) |
| All five fields can be typed into in every answer; the password is never shown (Fields) | 04, 06, 07 (`unprotected`); 14, 16, 23 (the password input holds the mark, not the password) |
| Not blank (empty or all spaces), in table order, only the first blank one reported, cursor in it (Fields) | 07 to 11 (one per field and message), 12 (two blanks), 13 (spaces) |
| A refused form is shown again as it came in, the password kept (Fields) | 07 to 11, 14, 15 (the kept password is the one written by the next Enter) |
| Stored as typed: no upper-casing, no trimming, any character as user type (Fields) | 18 (` mary`, `smith-jones`, `msj00001`, `pa ss`, `x`) |
| `User ID already exist...`, form kept, cursor in the first name (Fields) | 16 |
| Done: the five fields blanked, `User <id> has been added ...` green, the id up to its first space (Fields) | 06, 19 (`AB CD123` gives `User AB has been added ...`) |
| An id or password stored with lower-case letters cannot sign on (Fields) | 27 (password); the id case is COSGN00C-12 |
| One 80-byte record keyed by the id: id, names, password in clear, type, padded with spaces (Reads and writes) | 06, 15, 18, 19, 26; 28 (an upper-case user of type `A` added here signs on to the admin menu) |
| An existing user is protected by the file's refusal of a second record with the same key, and that record stays as it was (Reads and writes) | 16 (WRITE answered DUPLICATE, nothing changed) |
| The password in the page: a mark of nine underscores, sent back unchanged means untouched; a blank password is not kept and gets no mark (Known differences) | 14, 15, 10, 21 |
| Sessions: a post that does not bring back a page of this form is an arrival and adds nobody; posting an add a second time answers `User ID already exist...` (Known differences) | 29, 17 |
| The unused end of the record: the Java writes spaces (Known differences) | 06 and every record asserted |
| Clear, PA1 and PA2: the invalid-key message on an empty form (Known differences) | 25 (PA1) |
| Longer values: the page limits each input to the field's length; a request that carries more is cut (Known differences) | 30 (typed: the inputs keep 20 and 8 characters), 26 (forced: the record is cut) |

## Genuine differences

### 1. An administrator who passed through Account View cannot open the form (COUSR01C-31)

- **Rule:** "`/admin/users/add`, for administrators only: a signed-on user whose stored type is `A`.
  ... A signed-on user who is not an administrator is redirected to the main menu and adds nobody."
  (URL and access)
- **Steps:** sign on as ADMIN001; open `/accounts/view`; F3 (to the main menu); open
  `/admin/users/add`.
- **The notes say:** ADMIN001 is signed on and its stored type is still `A`: the empty form.
- **The Java does:** 303 to `/menu`, the main menu.
- **Why:** `AccountViewController.java:78` → `SignedOnUser.becomeRegularUser` (`SignedOnUser.java:52-56`)
  makes the session's user type `U`; `AccessFilter.java:65-66` checks the session's type. The COACTVWC,
  COCRDSLC and COCRDUPC notes document the lowering; the access sentence here does not. Same root
  cause as COUSR00C-04 (details in `notes/COUSR00C.md`).

## Rules skipped

| Rule | Why |
|---|---|
| The write: the file answered anything else, `Unable to Add User...` | A browser cannot make the user file fail. |
| Asked for with nobody signed on, sign-on answers keys other than Enter | Needs a page of this form posted after its session ended; no step ends the session while the form stays open. Enter is 01; the F3 case is shown on the list (COUSR00C-27). |
| A function key pressed without a modifier posts the form | The runner clicks the key's button; it does not use the keyboard handler. |
| Sessions: two tabs work on their own | A check drives one page in one browser context. |
| The program itself never asks who is signed on | Not observable from the page. |

## Notes on the checks

- **Runner gap: no resend step.** "Posting an add a second time" is approximated by typing the same
  five values and pressing Enter again on the blanked form (17); the answer is the same
  `User ID already exist...` with WRITE → DUPLICATE.
- **Runner gap: no "no request at all" expectation.** "It reads nothing before the write" and "No
  other file is touched" cannot be asserted. In `out-D/results.json` the Enter of 06, 15, 18 and 19
  makes exactly one record store request, the WRITE on USRSEC, and 16 exactly one WRITE answered
  DUPLICATE; F3 (20), F4 (21) and the regular user (02) make none (checked by hand).
- **Runner gap: the x-ray's `before` image.** "That record stays as it was" is asserted as WRITE →
  DUPLICATE plus `writesNothing` (16); the runner has no expectation on `before`.
- 30 ends on a `type` step: the browser itself keeps only the first 20 and 8 characters of what is
  typed, so the limit is the page's, not the server's. 26 forces longer values past the limit and
  shows the server cut.
- 22 adds `AAFOUR01`, which sorts before `ADMIN001`, so it is row 1 of the user list opened after F4.
- The cursor after a successful add, an invalid key and PA1 is in the first name; the notes do not
  say where, so no check asserts it.
- The notes give a kind only for the success message ("green, not an error", asserted as `success`
  in 06 and 19). The refusals, `User ID already exist...` and the invalid-key message show as errors
  in the runs; no check asserts that, since the notes do not say it.
