# The check runner

Each file in `cases/` holds the checks of one screen. A check quotes one rule from the screen's note in the release (`docs/programs/<PROGRAM>/README.md`), lists the steps a user takes, and says what the note says the screen then shows and does. The types are in [`src/model.ts`](src/model.ts); [`cases/COSGN00C.ts`](cases/COSGN00C.ts) is a short example.

```ts
{
  id: 'COSGN00C-05',
  program: 'COSGN00C',
  title: 'An unknown user id is not found',
  rule: 'User ID: The user id, with a to z turned to upper case, is the key of a record in the user file. ...',
  source: 'docs/programs/COSGN00C/README.md#fields-and-validation',
  steps: [{ open: '/signon' }, { type: { USERID: 'nobody99', PASSWD: 'password' } }, { press: 'ENTER' }],
  expect: {
    message: 'User not found. Try again ...',
    cursor: 'USERID',
    files: [{ op: 'READ', cluster: 'USRSEC', key: 'NOBODY99', outcome: 'NOT-FOUND' }],
  },
}
```

## How a check runs

1. A fresh browser context, so a fresh session. If an earlier check changed a record, the runner first reloads AWS's sample data through the application's own loader (`POST /__xray/api/reset`).
2. Each step runs as a user would: open an address, sign on through the sign-on screen, type into fields (protected fields refuse), press a key (the page's button for it, or a request naming Clear, PA1 or PA2, which a browser lacks). A `force` step sets values the way a hand-written request could, for the rules about what a browser can send and a terminal cannot.
3. After each step the page is read as a screen ([`src/screen.ts`](src/screen.ts)): every element with `data-field`, the message line and its kind, the field with the cursor (`autofocus`), the fields in error (`aria-invalid`), the protected fields, the keys offered. The x-ray requests of that step are attached.
4. After the last step the screen and the record file requests of the last key press are compared with the expectation ([`src/compare.ts`](src/compare.ts)), and the verdict is `match`, `differs` (with each difference), or `error` (the steps themselves failed).

## How the checks were written

Expected values come only from the notes. When a check differed, the steps were examined first (a wrong input, a field that still held an unseen value, a message after which a screen ignores the next key on purpose, a different caller), and only behaviour that still disagreed with its note is kept as a difference. Each screen's `notes/<PROGRAM>.md` lists the rules covered, the rules skipped with the reason, and any difference with its evidence.

## Commands

```bash
npm ci && npx playwright install chromium
npm run check -- --base http://localhost:8080                      # every check
npm run check -- --base http://localhost:8080 --only COUSR02C      # one screen, or an id prefix
npm run check -- --base http://localhost:8080 --shot-format jpeg   # smaller screenshots
npm test                                                           # the comparison's own tests
```
