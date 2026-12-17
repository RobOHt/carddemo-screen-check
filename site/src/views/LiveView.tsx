import { useEffect, useRef, useState } from 'react';
import { ExchangeView } from '../components/XrayPanel';
import { liveExchanges, type LiveInfo } from '../data';
import type { XrayExchange } from '../types';

/**
 * Follows a running instance: every key press anyone makes on its screens appears here with the
 * record store requests it made. Shown only when the explorer is served by an instance (/__xray/).
 */
export function LiveView({ info }: { info: LiveInfo }) {
  const [exchanges, setExchanges] = useState<XrayExchange[]>([]);
  const [error, setError] = useState<string | null>(null);
  const last = useRef(info.lastId > 20 ? info.lastId - 20 : 0);

  useEffect(() => {
    let stop = false;
    const poll = async () => {
      try {
        const fresh = await liveExchanges(last.current);
        if (fresh.length > 0) {
          last.current = Math.max(...fresh.map((e) => e.id));
          setExchanges((old) => [...fresh.reverse(), ...old].slice(0, 60));
        }
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
      if (!stop) setTimeout(poll, 1500);
    };
    void poll();
    return () => {
      stop = true;
    };
  }, []);

  return (
    <div className="page narrow">
      <h1>Live x-ray</h1>
      <p>
        This instance runs the release at <code>{(info.upstream ?? 'unknown').slice(0, 10)}</code>. Open <a href="../signon" target="_blank" rel="noreferrer">the screens</a> in another tab (ADMIN001 or USER0001, password PASSWORD) and every key press appears here, newest first, with the
        record store requests it made.
      </p>
      {error ? <p className="error-text">{error}</p> : null}
      {exchanges.length === 0 ? <p className="muted">Waiting for a key press.</p> : exchanges.map((e) => <ExchangeView key={e.id} exchange={e} />)}
    </div>
  );
}
