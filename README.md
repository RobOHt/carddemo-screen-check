# CardDemo screen check

Mechanical Orchard's Java CardDemo screens from [aws-carddemo-imogen](https://github.com/mechanical-orchard/aws-carddemo-imogen), built from outside, run on AWS's sample data, and held to their own notes, with an x-ray of the record file requests behind every key press.

**Live explorer: https://roboht.github.io/carddemo-screen-check/**

![The explorer showing check COSGN00C-12, a user added with a lower-case id who can never sign on, with the x-ray of the WRITE and the READ behind it](docs/uat/02-check-x-ray.png)

## What this is

On December 1, 2026 Mechanical Orchard published aws-carddemo-imogen, AWS CardDemo's seventeen CICS screens and ten batch jobs rewritten in Java by its Imogen platform. Every screen comes with a note in `docs/programs/<PROGRAM>/README.md` that states its keys, each field's rules, the message each refusal shows and where the cursor goes, and the release lists every place the Java differs from the original on purpose. This repository does three things with it.

1. **It builds the release as published.** The release resolves its libraries from a repository at `file:///opt/mo-maven-cache` that exists only inside Mechanical Orchard, so a clean checkout stops before compiling anything. The screens call eight classes of the private data library, and [`compat/`](compat/) supplies them as a tested stand-in written from the call sites, together with an empty platform BOM and an empty test harness placeholder, so the web module compiles from the published commit with no line changed and `docker compose up` starts all seventeen screens.
2. **It runs the notes as checks.** [`check/`](check/) turns each documented rule into steps a user takes in a fresh session and compares the page (read through the `data-field` attributes the screens render) and the record file requests of the last key press with what the note says. Across the seventeen screens there are 697 checks, and 684 of them behave as their note says.
3. **It shows what happens underneath.** [`xray/`](xray/) joins the unmodified application through Spring Boot's PropertiesLauncher and records, for every key press, each request the screens made of the record files, with the record read or written and, for a rewrite, the record it replaced. The explorer decodes every record with its copybook from AWS's CardDemo source.

## What it found

- **The release cannot be built outside Mechanical Orchard.** Its POM resolves `com.mechanicalorchard` libraries from `file:///opt/mo-maven-cache`, none of which is published, so a clean checkout stops with `Non-resolvable import POM ... platform-bom:pom:2026-11-17.1 (absent)`. The stand-ins here fix that for the web module; the batch module needs Imogen's runtime.
- **684 of 697 documented rules hold on the Java.** Each of the 13 checks that differ was traced to the Java and to the original COBOL in AWS's CardDemo, and in every one the Java follows the original program (for the user screens' access check, together with a difference the release already lists) while the screen's note states a simpler rule. They come from seven causes, for example Account Update, whose note promises `No change detected with respect to values fetched.` for an unchanged page, a message that neither the Java nor the original can reach for any account the screens can hold, because an empty account group is compared as LOW-VALUES against stored blanks. All seven, with the lines in the notes, the Java and the COBOL, are on the explorer's [Findings](https://roboht.github.io/carddemo-screen-check/#/findings) page.
- **`known-differences.md` and the INTCALC code disagree.** The page says the Java keeps every interest transaction id unique past 999,999, but `TransactionIds.next()` formats the count with `%06d` after a ten-character run date and the record keeps 16 characters, so the millionth id is stored as `2022071800100000`, the 100,000th. [`upstream-tests/`](upstream-tests/) shows it on the published class, copied byte for byte.
- **A rule kept on purpose.** A user added with a lower-case letter in the id is told the add worked and can never sign on, because sign-on upper-cases the id it reads. The x-ray shows the WRITE under `jdoe0001` and the READ under `JDOE0001` (check COSGN00C-12).

## How it was tested

- `compat/`: 18 JUnit tests of the stand-in (keyed reads, duplicate writes, rewrite and delete of a missing key, reading both ways in byte order, the load committed on close, the trace).
- `xray/`: 7 JUnit tests (the request filter, password masking, folding of sequential reads, byte-exact JSON).
- `check/`: 7 Vitest tests of the comparison the runner applies.
- `site/`: 7 Vitest tests of the copybook parser and the zoned decimal decoding.
- `upstream-tests/`: 2 JUnit tests on the release's own `TransactionIds`.
- The full run: 697 checks against the Docker build of the pinned commit, in four parts on four instances, recorded in `site/public/data`.
- The live explorer was walked through in a browser (overview, every screen's checks, a differing check, the x-ray of a rewrite with its before and after, the findings, a phone-sized window); screenshots are in [`docs/uat/`](docs/uat/).

## Run it

```bash
git clone https://github.com/RobOHt/carddemo-screen-check
cd carddemo-screen-check
docker compose -f docker/compose.yaml up --build
# screens:  http://localhost:8080/signon    (ADMIN001 or USER0001, password PASSWORD)
# explorer: http://localhost:8080/__xray/   (recorded checks plus a live x-ray of your key presses)

cd check && npm ci && npx playwright install chromium
npm run check -- --base http://localhost:8080          # all checks, results in check/out/results.json
npm run check -- --base http://localhost:8080 --only COSGN00C
```

## Layout

| Path | What it holds |
|---|---|
| `compat/` | The stand-ins: `data-representations` (eight classes on SQLite, plus the trace hook), `platform-bom`, `screen-test-placeholder` |
| `xray/` | The x-ray add-on (request filter, JSON API, reset through the application's own sample data loader) |
| `docker/` | The build of the release at the pinned commit and the run script |
| `check/` | The runner (`src/`), the checks per screen (`cases/`), and notes per screen on what is covered, skipped and why (`notes/`) |
| `site/` | The explorer, with the recorded run in `public/data` |
| `upstream-tests/` | Tests of plain classes of the release, copied byte for byte from the pinned commit |

## Limits

- The checks hold the Java to its own notes. They do not compare it with the original COBOL, which is what the release's oracle tests do, and those need Mechanical Orchard's private compiler and harness.
- The stand-in is not Mechanical Orchard's library. Normal requests behave as the screens expect, but the answers to a damaged or locked file are not exercised.
- Rules that need two terminals at once, a file that fails partway through a request, or data the screens cannot produce are listed as skipped in `check/notes/`.
- The batch jobs need Imogen's runtime and are not run here.

## Credits and license

Apache-2.0. AWS CardDemo is Apache-2.0, Copyright Amazon.com, Inc. or its affiliates; its six record copybooks are used by the explorer to decode records. aws-carddemo-imogen is Apache-2.0, Copyright Mechanical Orchard, Inc.; one of its classes is copied unchanged into `upstream-tests/`. This is an independent project by Robin Zhong and is not affiliated with Mechanical Orchard or AWS.
