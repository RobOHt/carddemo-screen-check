import type { Results, XrayExchange } from './types';

/** The recorded run that ships with the site. */
export async function loadResults(): Promise<Results> {
  const r = await fetch('data/results.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error(`data/results.json answered ${r.status}`);
  return (await r.json()) as Results;
}

export interface LiveInfo {
  upstream?: string;
  lastId: number;
  resetAllowed?: boolean;
}

/**
 * When the explorer is served by a running instance (at /__xray/), its x-ray API sits beside it at
 * api/. On GitHub Pages there is none, and the explorer shows the recorded run only.
 */
export async function liveInfo(): Promise<LiveInfo | null> {
  // GitHub Pages serves the recorded run only; there is no instance to ask.
  if (location.hostname.endsWith('github.io')) return null;
  try {
    const r = await fetch('api/info', { cache: 'no-store' });
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('application/json')) return null;
    return (await r.json()) as LiveInfo;
  } catch {
    return null;
  }
}

export async function liveExchanges(after: number): Promise<XrayExchange[]> {
  const r = await fetch(`api/exchanges?after=${after}`, { cache: 'no-store' });
  if (!r.ok) throw new Error(`api/exchanges answered ${r.status}`);
  return (await r.json()) as XrayExchange[];
}
