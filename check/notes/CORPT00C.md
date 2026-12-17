# CORPT00C (transaction reports): coverage notes

Source: `docs/programs/CORPT00C/README.md` at `d4c99a6`. 39 checks, run on instance C
(`http://127.0.0.1:18083`, clock 2026-12-17): all 39 match the notes. The job queue, which the
runner cannot read, was checked by hand (below).

## Covered

| Section of the notes | Rule | Checks |
|---|---|---|
| URL and access | Opening the address: the empty form, no message, cursor in Monthly | CORPT00C-01 |
| URL and access | Any user type; an administrator who opens the address gets the same form, F3 to the main menu | CORPT00C-02, CORPT00C-03 |
| URL and access | Nobody signed on: redirect to the sign-on screen, nothing written | CORPT00C-04 |
| URL and access | Main menu option 9; whatever the request carries is not read | CORPT00C-05 |
| Keys | Buttons for Enter and F3 | CORPT00C-06 |
| Keys | F3 to the main menu; nothing typed kept, no message | CORPT00C-34 |
| Keys | Every other key: invalid-key message, fields as typed, nothing checked or written | CORPT00C-35 |
| Fields and validation | Ten fields open in every answer | CORPT00C-07 |
| Fields and validation | One type field not blank (`Select a report type to print report...`) | CORPT00C-08 |
| Fields and validation | The first non-blank type field chooses, whatever it holds; Monthly and Yearly read no date field | CORPT00C-09, CORPT00C-10, CORPT00C-11 |
| Fields and validation | Each custom date field not blank, in page order, before any value is judged (all six messages) | CORPT00C-12 to CORPT00C-17 |
| Fields and validation | Months not above 12, days not above 31 (four messages) | CORPT00C-18, CORPT00C-19, CORPT00C-20, CORPT00C-21 |
| Fields and validation | Each date a day of the calendar, cursor in its month | CORPT00C-22, CORPT00C-23 |
| Fields and validation | Zero passes the month and day rules, then is no valid date | CORPT00C-24, CORPT00C-25 |
| Fields and validation | Converted and shown as two or four digits from then on (`1`, `24`, `-1`, `$9`, `26.9`) | CORPT00C-19, CORPT00C-26 |
| Fields and validation | Before 15 October 1582 accepted; the year 0000 with a month up to 12 and a day up to 31 accepted | CORPT00C-27 |
| Fields and validation | The dates compared neither with each other nor with today | CORPT00C-28 |
| Fields and validation | Confirmation blank: asks, naming the report (Monthly, Yearly, Custom) | CORPT00C-09, CORPT00C-10, CORPT00C-26 |
| Fields and validation | Y or y submits: green message, ten fields cleared; type and Y may come in one Enter | CORPT00C-29, CORPT00C-30, CORPT00C-31 |
| Fields and validation | N clears the ten fields, submits nothing, no message | CORPT00C-32 |
| Fields and validation | Any other character refused, named in the message | CORPT00C-33, CORPT00C-39 |
| Reads and writes | No record file read or written | `writesNothing` in 01, 04, 08, 09, 12-18, 22, 26, 29-36, 39; by hand, no record-store request at all in any CORPT00C check |
| Known differences | Administrators get the form; F3 to the main menu | CORPT00C-02, CORPT00C-03 |
| Known differences | No number in a date field: its digits in order, zero when none (`20X4` is 204, `AB` is 0) | CORPT00C-37 |
| Known differences | Clear: the form back empty with the invalid-key message | CORPT00C-36 |
| Known differences | A value longer than its field is cut; a character with no place in one byte is `?` | CORPT00C-38, CORPT00C-39 |

### Checked by hand: the queue

The queue file was removed before the final run, then read with
`docker exec swe19-carddemo-C cat /data/JOBS.queue`. It held exactly three jobs, from CORPT00C-29,
-30 and -31 (the N of CORPT00C-32, the refusals and the invalid keys added nothing): 51 lines,
1,023 bytes (341 a job), no line over 80 characters, each job from `//TRNRPT00 JOB 'TRAN
REPORT',CLASS=A,MSGCLASS=0,` to `/*EOF`, running `PROC=TRANREPT`. The dates:

| Check | `PARM-START-DATE` | `PARM-END-DATE` | Date line |
|---|---|---|---|
| CORPT00C-29, Monthly | `2026-12-01` | `2026-12-31` | `2026-12-01 2026-12-31` |
| CORPT00C-30, Yearly | `2026-01-01` | `2026-12-31` | `2026-01-01 2026-12-31` |
| CORPT00C-31, Custom 01/15/2026 to 12/31/2026 | `2026-01-15` | `2026-12-31` | `2026-01-15 2026-12-31` |

The first two jobs are identical once their dates are swapped (same checksum), so all of a job is
fixed text but the dates, as the notes say.

## Skipped

- "A record the queue does not take ends the writing with `Unable to Write TDQ (JOBS)...`": needs a
  queue file that cannot be opened or has no room.
- The two `Not a valid Year...` messages: the notes say they cannot be reached.
- "Short and erased fields" with null characters marking empty positions: the conversion gives the
  same number either way, so nothing on the screen tells the two readings apart.
- "Dates outside the range of the date routine": about the original's `CEEDAYS`; the Java side
  (year 0000, before 1582) is covered by CORPT00C-27 and CORPT00C-37.
- "a request that does not bring back a page of this form is an arrival and submits nothing": the
  runner cannot send an altered or foreign page; opening the address (CORPT00C-01) is the arrival
  it can make.
- PA1 and PA2: only Clear is checked; the three take the same path.
- Cursor positions the notes do not name (after `Select a report type...`, the blank-field and
  month/day refusals, the confirmation messages, a submission) are not asserted.

## Differences

None.

## Runner capabilities that would help

- An expectation on files outside the record store (the job queue), and one that no record-store
  request was made at all.
