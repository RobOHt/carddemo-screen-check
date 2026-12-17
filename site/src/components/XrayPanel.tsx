import { useState } from 'react';
import { visible } from '../format';
import type { XrayExchange, XrayRequest } from '../types';
import { RecordView } from './RecordView';

const CHANGES = new Set(['WRITE', 'REWRITE', 'DELETE']);

function outcomeClass(outcome?: string): string {
  if (!outcome || outcome === 'OK') return 'ok';
  if (outcome === 'END') return 'quiet';
  if (outcome.startsWith('ERROR')) return 'bad';
  return 'warn';
}

function RequestRow({ request }: { request: XrayRequest }) {
  const [open, setOpen] = useState(CHANGES.has(request.op) && request.outcome === 'OK');
  const hasRecord = request.record !== undefined || request.before !== undefined;
  const isRun = request.count !== undefined;
  return (
    <li className={`xr-request ${CHANGES.has(request.op) ? 'is-change' : ''}`}>
      <div className="xr-line">
        <span className={`op op-${request.op.toLowerCase()}`}>{request.op}</span>
        <code className="cluster">{request.cluster}</code>
        {isRun ? (
          <span className="xr-run">
            {request.count} {request.count === 1 ? 'record' : 'records'}
            {request.firstKey ? (
              <>
                , keys <code>{visible(request.firstKey)}</code>
                {request.lastKey && request.lastKey !== request.firstKey ? (
                  <>
                    {' '}
                    to <code>{visible(request.lastKey)}</code>
                  </>
                ) : null}
              </>
            ) : null}
            {request.end ? ', to the end of the file' : ''}
          </span>
        ) : request.key !== undefined ? (
          <span>
            key <code>{visible(request.key)}</code>
          </span>
        ) : null}
        <span className={`outcome ${outcomeClass(request.outcome)}`}>{request.outcome ?? ''}</span>
        {hasRecord ? (
          <button type="button" className="link-button" onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? 'Hide record' : 'Record'}
          </button>
        ) : null}
      </div>
      {open && hasRecord ? <RecordView cluster={request.cluster} record={request.record} before={request.before} /> : null}
    </li>
  );
}

export function ExchangeView({ exchange }: { exchange: XrayExchange }) {
  const fields = Object.entries(exchange.fields ?? {});
  return (
    <div className="xr-exchange">
      <div className="xr-head">
        <code>
          {exchange.method} {exchange.path}
        </code>
        {exchange.key ? <span className="key-chip">{exchange.key}</span> : null}
        <span className="muted">
          {exchange.status}
          {exchange.location ? ` to ${exchange.location.split('?')[0]}` : ''} · {exchange.ms} ms
        </span>
      </div>
      {fields.length > 0 ? (
        <p className="xr-fields">
          {fields.map(([name, value]) => (
            <span key={name}>
              <code>{name}</code>=<code>{JSON.stringify(value)}</code>{' '}
            </span>
          ))}
        </p>
      ) : null}
      {exchange.requests.length === 0 ? (
        <p className="muted small">No record store request.</p>
      ) : (
        <ul className="xr-requests">
          {exchange.requests.map((r, i) => (
            <RequestRow key={i} request={r} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** The record store requests of one step (one or more HTTP exchanges, a redirect included). */
export function XrayPanel({ exchanges, empty }: { exchanges: XrayExchange[]; empty?: string }) {
  if (exchanges.length === 0) return <p className="muted small">{empty ?? 'No request reached the screens.'}</p>;
  return (
    <div className="xray">
      {exchanges.map((e) => (
        <ExchangeView key={e.id} exchange={e} />
      ))}
    </div>
  );
}
