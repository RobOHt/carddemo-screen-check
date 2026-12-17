# COUSR02C (user update): checks and findings

Source: `docs/programs/COUSR02C/README.md` of aws-carddemo-imogen. Checks: `check/cases/COUSR02C.ts`.
Run against `http://127.0.0.1:18084` (container `swe19-carddemo-D`, clock 2026-12-17T15:00:00Z):
**38 checks, 37 match, 1 differs (genuine), 0 errors.** Every step's screen and x-ray exchanges are
in `check/out-D/results.json`.

Every check that saves asserts the exact 80-byte record the REWRITE wrote, from the x-ray.

## Rules covered

| Rule (section) | Checks |
|---|---|
| Asked for with nobody signed on: redirect to sign-on with this program and the key of the request (URL and access) | 01 (Enter: `Please enter User ID ...`) |
| A signed-on user who is not an administrator is redirected to the main menu; nothing is read or written (URL and access) | 02 |
| For administrators only: a signed-on user whose stored type is `A` (URL and access) | 04, **37 differs** |
| From the admin menu, option 3: the empty form, no message (URL and access) | 03 |
| From the user list, `U` or `u`: that user is fetched as by Enter and shown (URL and access) | 06 (and COUSR00C-29, -30) |
| Opening the address counts as coming from the admin menu (URL and access) | 04, 05 (F3 then goes to the admin menu) |
| Every arrival puts the cursor in the user id; the key that brought the user is not a key of the form (URL and access) | 03, 04, 06, 34 |
| The page has buttons for Enter, F3, F4, F5 and F12 (Keys) | 07 |
| Enter fetches the user: names, password (dark) and type, replacing whatever was typed; never saves (Keys) | 08, 09 |
| F5 checks the five fields and rewrites the user whose id is in the field now; the form stays as it was sent (Keys) | 12, 15 |
| F3 does what F5 does, then returns to the caller (list or admin menu) whatever the save did; a refusal is never seen (Keys) | 25 (admin menu), 26 (user list), 27 (refused save), 05 |
| F4 blanks the five fields and the message; nothing read or written (Keys) | 28 |
| F12 returns to the admin menu; nothing checked or written (Keys) | 29 (entered from the list, a change typed) |
| Every other key: the form as it came in with `Invalid key pressed. Please see below...` (Keys) | 30 (F6) |
| All five fields can be typed into in every answer, the user id after a fetch as well; the password is never shown (Fields) | 04, 08 (`unprotected`, password mark) |
| Not blank: Enter checks the user id only; F5 and F3 check all five in table order and report the first blank one with the cursor in it (Fields) | 10 (Enter), 14 to 18 (F5, one per field), 19 (two blanks), 27 (F3) |
| Taken as typed: no upper-casing, no trimming, any character as type (Fields) | 23 (` averardo`, `mazzi`, `x`), 38 (`user0001` is not found) |
| User id on Enter: otherwise the four other fields are blanked, `User ID NOT found...` (Fields) | 11, 38 |
| The fetch: `Press PF5 key to save your updates ...` (neutral) (Fields) | 06, 08 (kind `info`) |
| The save: no field differs from the record as it is now, `Please modify to update ...` (Fields) | 13 |
| The save: the user could not be read, nothing written, `Unable to Update User...` (Fields) | 20 |
| The save: done, `User <id> has been updated ...` green, the id up to its first space (Fields) | 12, 36 (`AB CD123` gives `User AB has been updated ...`) |
| The id in the field when F5 is pressed names the record saved: an id typed over a fetched one saves to that other user; an id not on file saves nothing (Fields) | 21, 20 |
| A password saved with lower-case letters cannot sign on; a new type or password counts from the next sign-on (Fields) | 32, 33 (type `A` lands on the admin menu), 35 (password `NEWPASS1` signs on) |
| Enter and an arrival from the list read one record (Reads and writes) | 06, 08 |
| F5 and F3 read the record for update and rewrite it: names, password in clear, type as received, padded with spaces; the id stays (Reads and writes) | 12, 21, 22, 23, 24, 25, 26 |
| No record is added (Reads and writes) | 20 |
| The password in the page: a mark of nine underscores, sent back unchanged means untouched (Known differences) | 06, 08 (mark shown), 12, 21 (the untouched mark writes the stored `PASSWORD` back) |
| Sessions: a post that does not bring back a page of this form is an arrival and saves nothing (Known differences) | 34 |
| Clear, PA1 and PA2: the invalid-key message on an empty form (Known differences) | 31 (PA2) |
| Longer values cut, a character outside ISO 8859-1 arrives as `?` (Known differences) | 24 (`LEE€` → `LEE?`, 24 characters cut to 20) |

"Neutral" for the fetch message is taken as the page's `info` kind, the one kind that is neither
error nor success.

## Genuine differences

### 1. An administrator who passed through Account View cannot open the form (COUSR02C-37)

- **Rule:** "`/admin/users/update`, for administrators only: a signed-on user whose stored type is
  `A`. ... A signed-on user who is not an administrator is redirected to the main menu; nothing is
  read or written." (URL and access)
- **Steps:** sign on as ADMIN001; open `/accounts/view`; F3 (to the main menu); open
  `/admin/users/update`.
- **The notes say:** ADMIN001 is signed on and its stored type is still `A`: the empty form.
- **The Java does:** 303 to `/menu`, the main menu.
- **Why:** `AccountViewController.java:78` → `SignedOnUser.becomeRegularUser` (`SignedOnUser.java:52-56`)
  makes the session's user type `U`; `AccessFilter.java:65-66` checks the session's type. The COACTVWC,
  COCRDSLC and COCRDUPC notes document the lowering; the access sentence here does not. Same root
  cause as COUSR00C-04 (details in `notes/COUSR00C.md`).

## Rules skipped

| Rule | Why |
|---|---|
| User id on Enter: `Unable to lookup User...` when the file cannot be read | A browser cannot make the user file fail. |
| The save: the user could not be rewritten (file failure) | Same; the not-on-file case is 20. |
| A change someone else made since the fetch is overwritten without notice | Needs a second session changing the user between Enter and F5; leaving the page loses what it holds. |
| "the id and the last 23 bytes stay as read" (the last 23 bytes) | Every record a browser can reach has spaces there (sample data, User Add), so "kept as read" cannot be told from "written as spaces". The id half is in every REWRITE asserted. |
| A function key pressed without a modifier posts the form | The runner clicks the key's button; it does not use the keyboard handler. |
| Sessions: two tabs work on their own | A check drives one page in one browser context. |
| The program itself never asks who is signed on | Not observable from the page. |
| The page limits each input to the field's length | Shown on User Add (COUSR01C-30); this page renders its inputs with the same field fragment. |

## Notes on the checks

- **F5 reads the record twice.** The x-ray of every save shows READ, READ, REWRITE of the same key
  (12, 21, ...): the read for update, then a read the data layer makes inside the rewrite to keep the
  record's before-image for the unit of work (`RecordFile.java:89`). The notes do not count the
  reads of a save, so this is not a difference.
- **Runner gap: no "no request at all" expectation.** "Nothing is read or written" (02, F4 in 28,
  F12 in 29) is asserted with `writesNothing`; in `out-D/results.json` those exchanges make no record
  store request at all, and Enter (08) and the arrival from the list (06) make exactly one READ
  (checked by hand).
- 17 empties the password field: it holds the fetched password behind its mark until it is typed
  into or emptied.
- 27 asserts the admin menu does not show `First Name can NOT be empty...`: the refusal is never seen.
- The notes give a kind only for the fetch (neutral, asserted as `info`) and the save done (green,
  asserted as `success`). Every other message of this screen (the five blank-field refusals,
  `User ID NOT found...`, `Please modify to update ...`, `Unable to Update User...`, the invalid-key
  message) shows as an error in the runs, and the cursor after a save is in the first name; no check
  asserts these, since the notes do not say them.
