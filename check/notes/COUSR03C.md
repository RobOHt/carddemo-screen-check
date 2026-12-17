# COUSR03C (user delete): checks and findings

Source: `docs/programs/COUSR03C/README.md` of aws-carddemo-imogen. Checks: `check/cases/COUSR03C.ts`.
Run against `http://127.0.0.1:18084` (container `swe19-carddemo-D`, clock 2026-12-17T15:00:00Z):
**32 checks, 31 match, 1 differs (genuine), 0 errors.** Every step's screen and x-ray exchanges are
in `check/out-D/results.json`.

## Rules covered

| Rule (section) | Checks |
|---|---|
| Asked for with nobody signed on: redirect to sign-on, which answers the key of the request (URL and access) | 01 (Enter: `Please enter User ID ...`) |
| Who may open it: a signed-on user who is not an administrator goes to `/menu`, nothing read or deleted (Known differences) | 02 |
| For administrators only: a signed-on user whose stored type is `A` (URL and access) | 04, **32 differs** |
| From the admin menu, option 4: the empty form, no message (URL and access) | 03 |
| From the user list, `D` or `d`: the user already read, `Press PF5 key to delete this user ...`, nothing deleted on the way (URL and access) | 06 (and COUSR00C-31, -32) |
| By opening the address: the empty form, as from the admin menu (URL and access) | 04, 05 (F3 then goes to the admin menu) |
| The confirmation flow: from the list, D, then F5 deletes, F3 returns to the list (URL and access; Keys) | 15 (the list then shows nine users) |
| Enter reads the user and shows first name, last name and type (Keys) | 07 |
| F3 back to the caller, the user list or the admin menu; deletes nothing (Keys) | 05, 22 |
| F4 empties the four fields and the message; reads and deletes nothing (Keys) | 23 |
| F5 deletes the user in the field at once: no confirmation, no Enter needed before (Keys) | 14 |
| F12 to the admin menu wherever the user came from; the key legend does not name it (Keys) | 24 (entered from the list), 25 |
| Any other key: the page again with `Invalid key pressed. Please see below...` (Keys) | 26 (F7) |
| User ID is the only field that can be typed into; no field is ever marked in error; the cursor is always in the user id (Fields) | 04, 07 (`unprotected`); `errors: []` in 07, 08, 10, 16; cursor in 03, 04, 06 to 10, 14, 16, 23, 26, 27, 29 |
| Enter or F5: not empty and not all spaces, the names stay as shown, `User ID can NOT be empty...` (error) (Fields) | 08 (Enter, emptied), 09 (F5, spaces) |
| Enter: by the exact key as typed: no upper-casing, a short id is no prefix, a space in front is part of the key; not found blanks the names, `User ID NOT found...` (error) (Fields) | 10, 11, 12, 13 |
| Enter: found, `Press PF5 key to delete this user ...` (information) (Fields) | 06, 07, 30 |
| F5: read and deleted, the four fields emptied, the message names the id up to its first space (success) (Fields) | 14, 18 (`AB CD123` gives `User AB has been deleted ...`) |
| F5: not on file, the page stays as it was sent, `Unable to Update User...` (error) (Fields) | 16 (the names read before stay beside the new id) |
| F5 deletes the id in the field, not the user shown (Fields) | 17 |
| No rule protects the signed-on administrator's own record or the last administrator (Fields) | 19, 21 |
| An answer that does not store into the names shows them as before: after an invalid key or an empty id (Fields) | 26, 08 |
| Enter reads one record by its full key (Reads and writes) | 07, 10, 11, 12 (READ under the key as typed) |
| F5 reads the record for update and deletes it in one unit of work (Reads and writes) | 14 |
| The password is read with the record and appears on no page (Reads and writes) | 07 |
| Deleting the signed-on administrator's record ends no session; that user is unknown from the next sign-on (Reads and writes) | 19 (the user list still opens), 20 (`User not found. Try again ...`) |
| What a page carries: a request with no intact page is an arrival, the empty form, nothing deleted, whatever key and id; only F5 on a page of the form deletes (Known differences) | 29 |
| Clear, PA1 and PA2: the invalid-key message and an empty form (Known differences) | 27 (Clear) |
| A key the application does not know: the same message with the page as sent (Known differences) | 28 (`f5` in lower case: nothing deleted) |
| An id longer than eight is cut to eight; a character outside Latin-1 is taken as `?` (Known differences) | 30, 31 |

## Genuine differences

### 1. An administrator who passed through Account View cannot open the form (COUSR03C-32)

- **Rule:** "`/admin/users/delete`, for administrators only: a signed-on user whose stored type is
  `A`." (URL and access)
- **Steps:** sign on as ADMIN001; open `/accounts/view`; F3 (to the main menu); open
  `/admin/users/delete`.
- **The notes say:** ADMIN001 is signed on and its stored type is still `A`: the empty form.
- **The Java does:** 303 to `/menu`, the main menu.
- **Why:** `AccountViewController.java:78` → `SignedOnUser.becomeRegularUser` (`SignedOnUser.java:52-56`)
  makes the session's user type `U`; `AccessFilter.java:65-66` checks the session's type. The COACTVWC,
  COCRDSLC and COCRDUPC notes document the lowering; the access sentence here does not. Same root
  cause as COUSR00C-04 (details in `notes/COUSR00C.md`).

## Rules skipped

| Rule | Why |
|---|---|
| Enter: the user file cannot be read, `Unable to lookup User...` | A browser cannot make the user file fail. |
| F5: the file cannot be read or changed, `Unable to Update User...` | Same; the not-on-file case is 16. |
| First name, last name and user type are protected | They are display elements, not inputs; the runner's `protected` only knows read-only inputs (see below). The user id is asserted open (04, 07). |
| A request that names no key | The runner always names a key; the same answer for a key it does not know is 28. |
| F3 and F12 hand over nothing of the form | The hand-over is sealed in the redirect; a browser only sees the target's first page (05, 22, 24). |
| A function key pressed without a modifier posts the form | The runner clicks the key's button; it does not use the keyboard handler. |
| What a page carries: two tabs are independent | A check drives one page in one browser context. |
| File errors: `RESP:` and `REAS:` in the application log | Not visible to a browser; the runner cannot read the application log. |
| The alarm | Nothing to observe. |

## Notes on the checks

- **Runner gap: display fields.** `protected` reports a display element as "(not an input)", so the
  rule that the names and type are protected cannot be asserted; a `type` step into them fails as
  "no field".
- **Runner workaround: an unknown key.** The runner's `Key` type has only real keys. 28 casts `'f5'`
  to `Key`; the runner then sends a request naming it, as it does for Clear. The application reads
  `f5` as an unknown key (only `F5` is F5), so nothing is deleted.
- **Runner gap: no "no request at all" expectation.** "Reads and deletes nothing" (F4, 23), "nothing
  is read or deleted" (02) and F3/F12 (05, 24) are asserted with `writesNothing`; in
  `out-D/results.json` those exchanges make no record store request (checked by hand).
- **F5 reads the record twice.** The x-ray of a delete shows READ, READ, DELETE of the same key
  (14): the read for update, then a read the data layer makes inside the delete to keep the
  before-image for the unit of work (`RecordFile.java:120`). The notes do not count the reads of F5,
  so this is not a difference.
- The page has a button for F12 in its key line (labelled `F12`); the notes only say the legend does
  not name it, which holds (25).
- Every message kind in the Fields table is asserted as the notes give it (error, information,
  success). The invalid-key message has no kind in the notes; it shows as an error, not asserted.
- 21 deletes ADMIN002 to ADMIN005 first; ADMIN001, signed on, is the last administrator and is
  deleted too.
