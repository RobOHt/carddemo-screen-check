import { useEffect, useMemo } from 'react';
import { CheckDetail, VerdictBadge } from '../components/CheckDetail';
import { GROUPS, screenName } from '../screens';
import type { CheckResult, Results } from '../types';

interface Props {
  results: Results;
  program?: string;
  id?: string;
  navigate: (hash: string) => void;
}

function counts(checks: CheckResult[]) {
  return {
    all: checks.length,
    match: checks.filter((c) => c.verdict === 'match').length,
    differs: checks.filter((c) => c.verdict === 'differs').length,
    error: checks.filter((c) => c.verdict === 'error').length,
  };
}

export function ChecksView({ results, program, id, navigate }: Props) {
  const byProgram = useMemo(() => {
    const map = new Map<string, CheckResult[]>();
    for (const r of results.results) map.set(r.program, [...(map.get(r.program) ?? []), r]);
    return map;
  }, [results]);
  const selectedProgram = program ?? GROUPS[0]?.screens[0]?.program ?? 'COSGN00C';
  const checks = byProgram.get(selectedProgram) ?? [];
  const selected = checks.find((c) => c.id === id) ?? checks.find((c) => c.verdict !== 'match') ?? checks[0];

  // On a narrow screen the lists stack above the check, so bring the chosen check into view.
  useEffect(() => {
    if (id && window.matchMedia('(max-width: 1180px)').matches) {
      document.querySelector('.detail-pane')?.scrollIntoView({ block: 'start' });
    }
  }, [id]);

  return (
    <div className="checks-layout">
      <nav className="screen-nav" aria-label="Screens">
        {GROUPS.map((g) => (
          <div key={g.name} className="nav-group">
            <p className="nav-group-name">{g.name}</p>
            <ul>
              {g.screens.map((s) => {
                const c = counts(byProgram.get(s.program) ?? []);
                const active = s.program === selectedProgram;
                return (
                  <li key={s.program}>
                    <a
                      href={`#/checks/${s.program}`}
                      className={active ? 'active' : ''}
                      aria-current={active ? 'page' : undefined}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`#/checks/${s.program}`);
                      }}
                    >
                      <span className="nav-name">{s.name}</span>
                      <span className="nav-counts">
                        {c.all === 0 ? (
                          <span className="muted">none</span>
                        ) : (
                          <>
                            <span className="count-match">{c.match}</span>
                            {c.differs > 0 ? <span className="count-differs">{c.differs}</span> : null}
                            {c.error > 0 ? <span className="count-error">{c.error}</span> : null}
                          </>
                        )}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <section className="check-list" aria-label={`Checks of ${screenName(selectedProgram)}`}>
        <h2>
          {screenName(selectedProgram)} <code className="muted">{selectedProgram}</code>
        </h2>
        <p className="muted small">
          {checks.length} checks, {counts(checks).match} match the notes
        </p>
        <ul>
          {checks.map((c) => (
            <li key={c.id}>
              <a
                href={`#/checks/${c.program}/${c.id}`}
                className={selected?.id === c.id ? 'active' : ''}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`#/checks/${c.program}/${c.id}`);
                }}
              >
                <VerdictBadge verdict={c.verdict} />
                <span className="check-title">{c.title}</span>
                <span className="check-id muted">{c.id}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <div className="detail-pane">{selected ? <CheckDetail key={selected.id} check={selected} /> : <p className="muted">No checks for this screen yet.</p>}</div>
    </div>
  );
}
