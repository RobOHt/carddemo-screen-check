# COUSR00C (user list): checks and findings

Source: `docs/programs/COUSR00C/README.md` of aws-carddemo-imogen. Checks: `check/cases/COUSR00C.ts`.
Run against `http://127.0.0.1:18084` (container `swe19-carddemo-D`, clock 2026-12-17T15:00:00Z):
**45 checks, 43 match, 2 differ (both genuine), 0 errors.** Every step's screen and x-ray exchanges
are in `check/out-D/results.json`.

Checks that need more than ten users add them on User Add (COUSR01C) inside the check: `USER0006`
(the eleventh), `USER0007`, and the ids `" SPACE01"`, `abc00001` and `12345678` for the key sequence.

## Rules covered

| Rule (section) | Checks |
|---|---|
| Asked for with nobody signed on: redirect to sign-on, handing over this program and the key of the request (URL and access) | 02 (Enter: `Please enter User ID ...`), 27 (F3 on a list page whose session ended: the sign-off text) |
| A signed-on user who is not an administrator is redirected to the main menu (URL and access; Known differences: Who may open it) | 03 |
| For administrators only: a signed-on user whose stored type is `A` (URL and access) | 01, **04 differs** |
| Reached from the admin menu, option 1 (URL and access) | 05 |
| Reached from User Update and User Delete with F3 when entered from the list; the list starts again at page 1 (URL and access; Fields) | 06 (from Delete; from Update see COUSR02C-26) |
| Every arrival lists page 1 from the first user, cursor in the search id; the key that brought the user is not a key of the list (URL and access) | 01, 05, 06 (F3 arrival shows the list, not the admin menu) |
| The page has buttons for Enter, F3, F7 and F8 (Keys) | 07 |
| F3 returns to the admin menu (Keys) | 08 |
| Every other key: the page as it came in with `Invalid key pressed. Please see below...` (Keys) | 09 (F5) |
| Enter without a selection lists page 1 from the search id, else from the first user (Keys) | 20, 10 (from page 2) |
| F7 on page 1 (page number 1) reads nothing: `You are already at the top of the page...` (Keys; Fields) | 11, 12 (page 1 started at a search id) |
| F8 when the last listing found no user after the page and no F7 since: `You are already at the bottom of the page...` (Fields) | 13 |
| Each page reads up to ten records and one more, to learn whether another page follows (Reads and writes) | 01 (ten READs), 14 (the eleventh READ, no bottom message) |
| F8: the users after the tenth row; the list ends within the page read: `You have reached the bottom of the page...` (Keys; Fields) | 15 |
| F7: the ten users before the first one shown; reading back meets the first user: `You have reached the top of the page...` (Keys; Fields) | 16, 17 (meets no first user: no message), 41 |
| F8 reads on when F7 was pressed since, even after a page with no user after it (Keys) | 18 |
| Only the search id and the ten selection fields can be typed into, empty rows' selection fields too (Fields) | 19 |
| Search id: where the list starts, at this id or the next higher; not a filter; blanked once the list is shown (Fields) | 20, 21, **24 differs** |
| Nothing typed is upper-cased or trimmed (Fields) | 22, 23 (search id), 30, 32 (lower-case selection) |
| All messages are shown as errors (Fields) | kind asserted in 01, 09, 11, 13, 16, 25, 36 |
| No user at or above the search id, or an empty file: `You are at the top of the page...`; the conversation ends (Fields; Known differences) | 25, 28 (all ten users deleted first), 26 (next key goes to sign-on), 27 |
| Selection `U`, `u`, `D`, `d` on a row that shows a user goes to Update or Delete for the id that row showed (Keys; Fields) | 29, 30, 31, 32 |
| The first marked row decides, before the search id is looked at (Fields) | 33, 34, 36 |
| Any other mark: `Invalid selection. Valid values are U and D`, the list read again as page 1 (Fields) | 36 (eleven users) |
| Only the last message is seen: the bottom message replaces the refusal unless an eleventh user follows (Fields) | 35 (ten users), 36 (eleven users) |
| On a row without a user a mark does nothing (Fields) | 37 (`U`), 38 (`X`: not refused) |
| Page number in eight digits, `00000001` (Fields) | 01, 15 (`00000002`), and most list checks |
| Key sequence of the original's file, forward and backward: space, lower case, upper case, digits (Reads and writes) | 39, 40, 41 (also 22, 23) |
| Nothing is written, rewritten or deleted (Reads and writes) | `writesNothing` in every check that ends on the list |
| A request that brings back no intact page is an arrival, whatever key, search id or selection it names (Known differences: What a page carries) | 45 |
| Clear, PA1 and PA2: the invalid-key message over empty rows (Known differences) | 42 (Clear) |
| A search id longer than eight is cut to eight, a selection to its first character (Known differences) | 43, 44 |

## Genuine differences

### 1. An administrator who passed through Account View loses the list (COUSR00C-04)

- **Rule:** "`/admin/users`, for administrators only: a signed-on user whose stored type is `A`. ...
  A signed-on user who is not an administrator is redirected to the main menu." (URL and access)
- **Steps:** sign on as ADMIN001; open `/accounts/view`; press F3 (Account View transfers to the main
  menu); open `/admin/users`.
- **The notes say:** ADMIN001 is still signed on (the session continues to the main menu) and its
  stored type is still `A` (nothing changed the user record), so the list is shown.
- **The Java does:** `GET /admin/users` answers 303 to `/menu`; the main menu is shown. No user file
  request is made: the decision is taken from the session, not the stored record.
- **Why:** `AccountViewController.java:78` calls `SignedOnUser.becomeRegularUser(request)` before
  its F3 transfer; `SignedOnUser.java:52-56` replaces the session's user with one of type `U`;
  `AccessFilter.java:65-66` redirects an `admin` route to `/menu` when the session's type is not an
  administrator. The same holds after Account Update, the card list, Card View and Card Update
  (`becomeRegularUser` in each controller).
- **Note:** other notes do document the lowering: COACTVWC ("The user goes on as a regular user,
  whoever signed on") and COCRDSLC and COCRDUPC ("so an administrator's session loses the
  administrators' screens from here on"). The access sentence of the four user screens (and of
  COADM01C) says "stored type", which the session no longer reflects. The same check differs on
  COUSR01C (31), COUSR02C (37) and COUSR03C (32).

### 2. The search id is not blanked when F7 shows the previous page (COUSR00C-24)

- **Rule:** "Search id (`USRIDIN`, 8) | None. It is where the list starts ... It is not a filter,
  and it is blanked once the list is shown." (Fields and validation)
- **Steps:** add USER0006; open the list; F8 (page 2 shows USER0006); type `USER0003` in the search
  id; F7.
- **The notes say:** the list is shown (page 1, `You have reached the top of the page...`) and the
  search id is blanked.
- **The Java does:** page 1 is listed as expected (x-ray: READ USER0006, then USER0005 back to
  ADMIN001), but the search id still shows `USER0003`. A following Enter would start the list there.
- **Why:** `UserList.java:223` takes the typed search id into the key press; `listForwardFrom`
  blanks it after a listing (`UserList.java:372`), `listBackwardFrom` (`UserList.java:387-426`)
  never does; its Javadoc says so: "the search id stays as it came back" (`UserList.java:384-385`).
  Forward listings (Enter, F8) blank it, so the notes hold for those.
- **Weight:** minor; the field shows what the user typed, nothing is read from it until Enter.

## Rules skipped

| Rule | Why |
|---|---|
| Any read: the user file cannot be read, `Unable to lookup User...` | A browser cannot make the user file fail. |
| F7: "fewer than ten users fill the bottom rows" | From one page the pages are always ten users apart (a page 2 exists only after a full page 1, and leaving the page drops its position), so reading back always finds ten. It takes users deleted by another session between two keys. The other half of the rule (meeting the first user) is 16 and 41. |
| The conversation that ends: "F7 or F8 after the users around the kept id were deleted" | Same: needs a second session deleting users while the list page is open. The search-id and empty-file cases are 25 to 28. |
| F7: "The page number is ... 0" | Not reachable: a listing that finds no user ends the conversation instead of showing page 0. Page number 1 is 11 and 12. |
| What a page carries: two tabs page and select on their own | A check drives one page in one browser context. |
| "the other keys are under Other keys" | The runner reads them (`otherKeys`) but has no expectation for them; only the key line is asserted (07). |
| File errors: `RESP:` and `REAS:` in the application log | Not visible to a browser; the runner cannot read the application log. |
| The alarm | Nothing to observe. |

## Notes on the checks

- **Runner gap: no "no request at all" expectation.** "On page 1 nothing is read" (F7), "Otherwise
  nothing is read" (F8) and the regular user's redirect are asserted with `writesNothing` only. In
  `out-D/results.json` the last exchange of 03, 11, 12 and 13 has no record store request at all
  (checked by hand).
- **Runner gap: display fields.** `protected` only knows read-only inputs. The row fields (user id,
  names, type, page number) are display elements, so 19 asserts the eleven inputs as open
  (`unprotected`) and cannot assert the others as closed.
- The x-ray of every listing starts with START-BEGIN and a folded READ-NEXT run over all keys (the
  data layer learns the key sequence), then one READ per row. With exactly ten users the "one more"
  read meets the end of the file inside the application and makes no record store request; with
  eleven it is the READ of USER0006 (14).
- 17 expects no message: reading back from USER0007 fills ten rows (ADMIN002 to USER0006) and the
  read after them finds ADMIN001, so the first user of the file is not met. The page number goes
  from 2 to 1.
- 18: after F7 on page 1, F8 reads after the tenth row; there is no user there, so the page shows no
  rows and the bottom message ("the users after the tenth row" are none).
- 26 and 27 show the session really ends: the next Enter gets sign-on's answer to Enter, the next
  F3 sign-on's answer to F3 (the key is handed over, docs/programs/COSGN00C/README.md#url-and-access).
- 45 replaces the page's sealed `state` with a broken value (`force`), which is what "no intact page"
  means for a hand-written request.
