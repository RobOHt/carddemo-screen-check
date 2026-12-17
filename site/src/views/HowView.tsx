import { THIS_REPO, UPSTREAM_REPO, UPSTREAM_SHA } from '../screens';

export function HowView() {
  return (
    <div className="page narrow prose">
      <h1>How it works</h1>

      <h2>Building the release as published</h2>
      <p>
        The build starts from <a href={`${UPSTREAM_REPO}/tree/${UPSTREAM_SHA}`}>{UPSTREAM_SHA.slice(0, 10)}</a>, the release commit, downloaded as it is. Its parent POM imports a platform BOM and pins the data library from a repository at{' '}
        <code>file:///opt/mo-maven-cache</code>. In the Docker build that directory holds three stand-ins, so Maven finds every artifact the POM names and the web module compiles from the published source with no line changed.
      </p>
      <ul>
        <li>
          <strong>data-representations 6.6.4.</strong> The screens call eight classes of it, all from <code>carddemo.web.data</code>, to keep the six VSAM files of the original in SQLite. The stand-in implements exactly that surface, written from the
          call sites and the behaviour they rely on (a keyed read that answers null, a duplicate write, a rewrite or delete of a missing key, reading forward and backward from either end, a load that commits on close), with 18 tests. Each record is kept
          whole as its fixed-length bytes, as the web module's README describes.
        </li>
        <li>
          <strong>platform-bom.</strong> Empty except for versions of the batch module's libraries, because Maven reads every module's POM even when it builds one. None of those libraries exists outside Mechanical Orchard, so the batch jobs are not
          built.
        </li>
        <li>
          <strong>screen-test.</strong> An empty placeholder for the test-scoped harness, so dependency resolution succeeds with tests skipped. The release's own screen tests need the real harness and the COBOL oracle.
        </li>
      </ul>

      <h2>The x-ray</h2>
      <p>
        The stand-in reports every request it carries out, with the record read or written and, for a rewrite or delete, the record it replaced. A separate jar joins the unmodified application through Spring Boot's PropertiesLauncher and files those
        requests under the HTTP request that made them, then serves them at <code>/__xray/api/exchanges</code>. The explorer decodes each record with its copybook from AWS's CardDemo source, so a balance reads as <code>158.00</code> rather than{' '}
        <code>00000001580{'{'}</code>. Runs of sequential reads are folded into one line, which makes visible that every list page browses all keys of its file before it shows ten rows.
      </p>

      <h2>The checks</h2>
      <p>
        Every screen of the release has a note in <code>docs/programs/&lt;PROGRAM&gt;/README.md</code> with its keys, its fields and their rules, the message each refusal shows and where the cursor goes. Each check quotes one of those rules, takes the
        steps a user would take in a fresh session, reads the page the way the screens are built (every field carries <code>data-field</code>, the message line says its kind, the cursor is the field with <code>autofocus</code>), and compares the result,
        and the record requests of the last key press, with what the note says. The sample data is reloaded through the application's own loader after any check that changed a record, and the clock is fixed, so every run starts from the same place.
      </p>
      <p>
        The expected values come only from the notes. When a check differed, the steps were examined first (a wrong input, a field that still held an unseen value, a message after which the next key is ignored on purpose), and only a behaviour that
        still disagreed with its note is reported as a difference.
      </p>

      <h2>What this does not show</h2>
      <ul>
        <li>The checks hold the Java to its notes. They do not compare it with the original COBOL, which is what the release's oracle tests do, and they cannot run without the private oracle.</li>
        <li>The stand-in is not Mechanical Orchard's library. Normal requests behave as the screens expect, but the answers to failing files (the RESP codes of a damaged or locked file) are not exercised here.</li>
        <li>Rules that need two terminals at once, a file that fails partway through a request, or data the screens cannot produce are listed as skipped in each screen's notes in the repository.</li>
        <li>The batch jobs need Imogen's runtime and are not run.</li>
      </ul>

      <h2>Run it</h2>
      <pre>
        {`git clone ${THIS_REPO}
cd carddemo-screen-check
docker compose -f docker/compose.yaml up --build
cd check && npm ci && npx playwright install chromium
npm run check -- --base http://localhost:8080        # writes check/out/results.json`}
      </pre>
      <p className="small muted">
        An independent project by Robin Zhong, not affiliated with Mechanical Orchard or AWS. AWS CardDemo is Apache-2.0, Copyright Amazon.com, Inc. or its affiliates. aws-carddemo-imogen is Apache-2.0, Copyright Mechanical Orchard, Inc.
      </p>
    </div>
  );
}
