import { useState } from 'react';
import { rows } from '../expectations';
import { FINDINGS } from '../findings';
import { describeStep, verdictLabel } from '../format';
import { screenName, sourceUrl } from '../screens';
import type { CheckResult } from '../types';
import { XrayPanel } from './XrayPanel';

export function VerdictBadge({ verdict }: { verdict: CheckResult['verdict'] }) {
  return <span className={`badge badge-${verdict}`}>{verdict === 'match' ? 'match' : verdict === 'differs' ? 'differs' : 'error'}</span>;
}

export function CheckDetail({ check }: { check: CheckResult }) {
  const last = check.steps.at(-1);
  const [openStep, setOpenStep] = useState<number>(check.steps.length - 1);
  const [zoom, setZoom] = useState(false);
  const table = last ? rows(check.expect, last.screen, last.exchanges) : [];

  return (
    <article className="detail" aria-labelledby="check-title">
      <header className="detail-head">
        <div>
          <p className="eyebrow">
            {check.id} · {screenName(check.program)} ({check.program})
          </p>
          <h2 id="check-title">{check.title}</h2>
        </div>
        <span className={`verdict verdict-${check.verdict}`}>{verdictLabel(check.verdict)}</span>
      </header>

      <section>
        <h3>What the notes say</h3>
        <blockquote className="rule">{check.rule}</blockquote>
        <p className="small">
          <a href={sourceUrl(check.source)} target="_blank" rel="noreferrer">
            {check.source}
          </a>
        </p>
        {check.note ? <p className="note">{check.note}</p> : null}
      </section>

      {(() => {
        const finding = FINDINGS.find((f) => f.checks?.includes(check.id) && f.kind !== 'kept-rule');
        if (!finding || check.verdict === 'match') return null;
        return (
          <section className="why">
            <h3>Why it differs</h3>
            <p className="why-title">
              <a href={`#/findings`}>{finding.title}</a>
            </p>
            <p>{finding.summary}</p>
            <ul className="evidence">
              {finding.evidence.map((e) => (
                <li key={e.label}>{e.href ? <a href={e.href} target="_blank" rel="noreferrer">{e.label}</a> : e.label}</li>
              ))}
            </ul>
          </section>
        );
      })()}

      {check.verdict === 'error' ? (
        <section>
          <h3>Why it could not run</h3>
          <p className="error-text">{check.error}</p>
        </section>
      ) : null}

      {table.length > 0 ? (
        <section>
          <h3>Expected and observed after the last step</h3>
          <table className="compare">
            <thead>
              <tr>
                <th />
                <th>The notes</th>
                <th>The Java</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {table.map((r, i) => (
                <tr key={i} className={r.ok ? '' : 'mismatch'}>
                  <th scope="row">{r.label}</th>
                  <td>
                    <code>{r.expected}</code>
                  </td>
                  <td>
                    <code>{r.observed}</code>
                  </td>
                  <td className="mark" aria-label={r.ok ? 'agrees' : 'differs'}>
                    {r.ok ? '✓' : '✕'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

      <section>
        <h3>Steps, and the record store requests each one made</h3>
        <ol className="steps">
          {check.steps.map((s, i) => {
            const writes = s.exchanges.reduce((n, e) => n + e.requests.filter((r) => ['WRITE', 'REWRITE', 'DELETE'].includes(r.op)).length, 0);
            const reads = s.exchanges.reduce((n, e) => n + e.requests.length, 0) - writes;
            const open = openStep === i;
            return (
              <li key={i} className={open ? 'open' : ''}>
                <button type="button" className="step-line" onClick={() => setOpenStep(open ? -1 : i)} aria-expanded={open}>
                  <span className="step-n">{i + 1}</span>
                  <span className="step-text">{describeStep(s.step)}</span>
                  <span className="step-result">
                    <code>{s.screen.isScreen ? s.screen.program : 'plain text'}</code>
                    {s.screen.message.trim() ? <span className="step-msg">{s.screen.message.trim()}</span> : null}
                  </span>
                  <span className="step-io muted">
                    {reads > 0 ? `${reads} read${reads === 1 ? '' : 's'}` : ''}
                    {reads > 0 && writes > 0 ? ', ' : ''}
                    {writes > 0 ? `${writes} change${writes === 1 ? '' : 's'}` : ''}
                  </span>
                </button>
                {open ? (
                  <div className="step-body">
                    <XrayPanel exchanges={s.exchanges} />
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>

      {check.screenshot ? (
        <section>
          <h3>The page after the last step</h3>
          <button type="button" className={`shot ${zoom ? 'zoomed' : ''}`} onClick={() => setZoom(!zoom)} aria-label="Enlarge the screenshot">
            <img src={`data/${check.screenshot}`} alt={`The ${screenName(check.program)} page after the last step of ${check.id}`} loading="lazy" />
          </button>
        </section>
      ) : null}
    </article>
  );
}
