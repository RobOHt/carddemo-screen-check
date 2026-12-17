import type { ReactNode } from 'react';
import { GROUPS, SCREENS, THIS_REPO, UPSTREAM_REPO } from '../screens';
import type { Results } from '../types';

interface Props {
  results: Results;
  navigate: (hash: string) => void;
}

function Link({ hash, navigate, children }: { hash: string; navigate: (h: string) => void; children: ReactNode }) {
  return (
    <a
      href={hash}
      onClick={(e) => {
        e.preventDefault();
        navigate(hash);
      }}
    >
      {children}
    </a>
  );
}

export function OverviewView({ results, navigate }: Props) {
  const s = results.summary;
  const programs = new Set(results.results.map((r) => r.program));
  const featured = results.results.find((r) => r.id === 'COSGN00C-12');
  const writeKey = featured?.steps
    .flatMap((st) => st.exchanges)
    .flatMap((e) => e.requests)
    .find((r) => r.op === 'WRITE' && r.cluster === 'USRSEC');
  const readKey = featured?.steps.at(-1)?.exchanges.flatMap((e) => e.requests).find((r) => r.op === 'READ' && r.cluster === 'USRSEC');

  return (
    <div className="page">
      <section className="hero">
        <p className="eyebrow">An outside check of aws-carddemo-imogen</p>
        <h1>The Java CardDemo screens, built, run and held to their own notes</h1>
        <p className="lead">
          Mechanical Orchard published <a href={UPSTREAM_REPO}>aws-carddemo-imogen</a> on December 1, 2026, AWS CardDemo's seventeen CICS screens and ten batch jobs rewritten in Java by Imogen, with a note for every screen that states each rule a user can
          observe. The release cannot be built outside Mechanical Orchard, so this project builds its web module unmodified against small stand-ins, runs it on AWS's sample data, turns the screen notes into checks that run against the Java, and records
          what every key press reads and writes in the record files.
        </p>
      </section>

      <section className="stats" aria-label="Summary">
        <div className="stat">
          <span className="stat-n">{programs.size || SCREENS.length}</span>
          <span className="stat-l">screens checked</span>
        </div>
        <div className="stat">
          <span className="stat-n">{s.checks}</span>
          <span className="stat-l">documented rules run as checks</span>
        </div>
        <div className="stat good">
          <span className="stat-n">{s.match}</span>
          <span className="stat-l">behave as the notes say</span>
        </div>
        <div className={`stat ${s.differs + s.error > 0 ? 'warn' : ''}`}>
          <span className="stat-n">{s.differs + s.error}</span>
          <span className="stat-l">to look at</span>
        </div>
      </section>

      <section className="cards">
        <article className="card">
          <h2>It builds and runs</h2>
          <p>
            The published POM resolves Imogen's libraries from <code>file:///opt/mo-maven-cache</code>, which only exists inside Mechanical Orchard. The screens need eight classes of the data library, so a tested stand-in written from their call sites
            lets the unmodified source build, and <code>docker compose up</code> starts all seventeen screens.
          </p>
          <Link hash="#/how" navigate={navigate}>
            How it is built
          </Link>
        </article>
        <article className="card">
          <h2>The notes, run as checks</h2>
          <p>
            Each check quotes one rule from <code>docs/programs</code>, takes the steps a user would take, and compares what the page shows and what the record files receive with what the note says. {s.match} of {s.checks} agree.
          </p>
          <Link hash="#/checks" navigate={navigate}>
            Browse the checks
          </Link>
        </article>
        <article className="card">
          <h2>Findings</h2>
          <p>
            Every check that did not match its note was traced to the Java and to the original COBOL, and in each the Java follows the original, or a difference the release already lists, while the note states a simpler rule. One more finding is a place where{' '}
            <code>known-differences.md</code> and the code disagree, shown by a test.
          </p>
          <Link hash="#/findings" navigate={navigate}>
            Read the findings
          </Link>
        </article>
      </section>

      <section className="by-screen" aria-label="Checks per screen">
        <h2>Every screen</h2>
        <table className="screen-table">
          <thead>
            <tr>
              <th>Screen</th>
              <th>Program</th>
              <th className="num">Checks</th>
              <th className="num">Match</th>
              <th className="num">Differ</th>
            </tr>
          </thead>
          <tbody>
            {GROUPS.flatMap((g) => g.screens).map((sc) => {
              const mine = results.results.filter((r) => r.program === sc.program);
              const match = mine.filter((r) => r.verdict === 'match').length;
              return (
                <tr key={sc.program}>
                  <td>
                    <Link hash={`#/checks/${sc.program}`} navigate={navigate}>
                      {sc.name}
                    </Link>
                  </td>
                  <td>
                    <code>{sc.program}</code>
                  </td>
                  <td className="num">{mine.length}</td>
                  <td className="num good-n">{match}</td>
                  <td className={`num ${mine.length - match > 0 ? 'warn-n' : 'muted'}`}>{mine.length - match}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {featured ? (
        <section className="featured">
          <h2>What the x-ray shows</h2>
          <p>
            An administrator adds user <code>jdoe0001</code> and is told it worked, yet that user can never sign on. Behind the two screens are two requests of the user file that never meet, a write under the key as typed and a read under the key
            upper-cased.
          </p>
          <div className="mini-xray">
            {writeKey ? (
              <p>
                <span className="op op-write">WRITE</span> <code>USRSEC</code> key <code>{writeKey.key}</code> <span className="outcome ok">{writeKey.outcome}</span>
                <span className="muted small"> User add, Enter</span>
              </p>
            ) : null}
            {readKey ? (
              <p>
                <span className="op op-read">READ</span> <code>USRSEC</code> key <code>{readKey.key}</code> <span className="outcome warn">{readKey.outcome}</span>
                <span className="muted small"> Sign-on, Enter</span>
              </p>
            ) : null}
          </div>
          <Link hash={`#/checks/${featured.program}/${featured.id}`} navigate={navigate}>
            Open check {featured.id}
          </Link>
        </section>
      ) : null}

      <section className="run-it">
        <h2>Run it yourself</h2>
        <pre>
          {`git clone ${THIS_REPO}
cd carddemo-screen-check
docker compose -f docker/compose.yaml up --build
# screens: http://localhost:8080/signon   (ADMIN001 or USER0001, password PASSWORD)
# x-ray:   http://localhost:8080/__xray/
cd check && npm ci && npx playwright install chromium && npm run check -- --base http://localhost:8080`}
        </pre>
      </section>
    </div>
  );
}
