import { FINDINGS, type Finding } from '../findings';
import { screenName } from '../screens';
import type { Results } from '../types';
import { VerdictBadge } from '../components/CheckDetail';

const KIND_LABEL: Record<Finding['kind'], string> = {
  release: 'The release',
  'known-differences': 'The code and known-differences.md disagree',
  notes: 'A screen note and the program disagree; the Java follows the original',
  'kept-rule': 'Kept on purpose',
};

export function FindingsView({ results, navigate }: { results: Results; navigate: (hash: string) => void }) {
  const differing = results.results.filter((r) => r.verdict !== 'match');
  return (
    <div className="page narrow">
      <h1>Findings</h1>
      <p className="lead">
        What building, running and checking the release turned up. Each finding links to its evidence in the release at the commit the checks ran against, to the original COBOL in AWS's CardDemo where it matters, and to the checks that show it.
      </p>
      <p>
        Every check that did not match its note was traced to its cause. In each case the Java follows the original COBOL program, or for the user screens' access check a difference the release already lists, and the note states a
        simpler rule than the program has. They are places where the notes, which a business reads as the rules, could say more.
      </p>
      {FINDINGS.map((f) => (
        <section key={f.id} className="finding" id={f.id}>
          <p className="eyebrow">{KIND_LABEL[f.kind]}</p>
          <h2>{f.title}</h2>
          <p>{f.summary}</p>
          <ul className="evidence">
            {f.evidence.map((e) => (
              <li key={e.label}>{e.href ? <a href={e.href} target="_blank" rel="noreferrer">{e.label}</a> : e.label}</li>
            ))}
            {(f.checks ?? []).map((id) => {
              const c = results.results.find((r) => r.id === id);
              return c ? (
                <li key={id}>
                  <a
                    href={`#/checks/${c.program}/${c.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`#/checks/${c.program}/${c.id}`);
                    }}
                  >
                    Check {c.id}, {c.title}
                  </a>
                </li>
              ) : null;
            })}
          </ul>
        </section>
      ))}
      <section className="finding">
        <p className="eyebrow">Checks that did not match the notes</p>
        <h2>
          {differing.length === 0 ? 'Every check matched' : `${differing.length} ${differing.length === 1 ? 'check' : 'checks'} to look at`}
        </h2>
        {differing.length === 0 ? (
          <p>Every documented rule that was turned into a check behaves on the Java as its screen's notes say.</p>
        ) : (
          <ul className="diff-list">
            {differing.map((c) => (
              <li key={c.id}>
                <a
                  href={`#/checks/${c.program}/${c.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`#/checks/${c.program}/${c.id}`);
                  }}
                >
                  <VerdictBadge verdict={c.verdict} /> <strong>{c.id}</strong> {c.title}
                </a>
                <span className="muted small"> {screenName(c.program)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
