# COSGN00C (sign-on): coverage notes

Source: `docs/programs/COSGN00C/README.md` at `d4c99a6`. 23 checks, all matching the notes.

## Covered

| Section of the notes | Rule | Checks |
|---|---|---|
| URL and access | Opening the address: the empty screen, cursor on the user id, no message | COSGN00C-01 |
| URL and access | A signed-on user who opens it stays signed on until a sign-on or F3 | COSGN00C-22 |
| URL and access | From F3 on a menu, or a menu asked for without a sign-on: the same empty screen, and the session ends | COSGN00C-21, COSGN00C-23 |
| URL and access | Another screen that needs a sign-on, opened without one: `Please enter User ID ...` | COSGN00C-20 |
| URL and access | After a sign-on, `/admin` for type A and `/menu` for others, with the id upper-cased | COSGN00C-07, COSGN00C-08 |
| Keys | Enter checks the two fields; F3 ends the session with the sign-off text; any other key, Clear included, is an invalid key with both fields as on the first screen | COSGN00C-02, COSGN00C-09, COSGN00C-10, COSGN00C-11 |
| Fields and validation | User id not empty and not all spaces | COSGN00C-02, COSGN00C-19 |
| Fields and validation | Password not empty (an emptied field) | COSGN00C-03 |
| Fields and validation | User id, upper-cased, must be a key of the user file | COSGN00C-05 |
| Fields and validation | Password, upper-cased, must equal the stored password | COSGN00C-06 |
| Fields and validation | Fields take eight characters, a longer value is cut, a leading space counts | COSGN00C-17, COSGN00C-18 |
| Fields and validation | The hidden field: underscores on the first screen and after an invalid key, otherwise the password of the last Enter, delivered again when untouched | COSGN00C-04, COSGN00C-15, COSGN00C-16 |
| Fields and validation | A stored id or password with a lower-case letter can never be matched (added through User Add) | COSGN00C-12 |
| Fields and validation | The header with transaction, program, date, time, application id and system id; buttons for Enter and F3 | COSGN00C-13 |
| Known differences | The password is never written into a page; the input carries a mark of nine underscores | COSGN00C-14 |
| Reads and writes | One read of the user file by the full key; nothing written | COSGN00C-04, COSGN00C-05, COSGN00C-17, COSGN00C-18 (x-ray) |

## Skipped

- "The user file read ends normally or with not found, else `Unable to verify the User ...`": needs a user file that fails on read, which the screens cannot produce.
- "A sign-on ends any earlier session and starts one under a new session id": the session id is a cookie the page does not show; the end of the earlier session is covered indirectly by COSGN00C-23.
- Letters outside a to z, brackets and the circumflex compared as typed: stated as checked by the release's Java-only tests; not repeated here.

## Differences

None.
