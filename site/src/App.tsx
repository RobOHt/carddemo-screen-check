import { useCallback, useEffect, useState } from 'react';
import { liveInfo, loadResults, type LiveInfo } from './data';
import { THIS_REPO, UPSTREAM_REPO } from './screens';
import type { Results } from './types';
import { ChecksView } from './views/ChecksView';
import { FindingsView } from './views/FindingsView';
import { HowView } from './views/HowView';
import { LiveView } from './views/LiveView';
import { OverviewView } from './views/OverviewView';

function parseHash(hash: string): string[] {
  return hash.replace(/^#\/?/u, '').split('/').filter(Boolean);
}

export function App() {
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [live, setLive] = useState<LiveInfo | null>(null);
  const [route, setRoute] = useState<string[]>(parseHash(window.location.hash));

  useEffect(() => {
    loadResults().then(setResults, (e: unknown) => setError(e instanceof Error ? e.message : String(e)));
    void liveInfo().then(setLive);
    const onHash = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((hash: string) => {
    if (window.location.hash !== hash) window.location.hash = hash;
    setRoute(parseHash(hash));
    window.scrollTo({ top: 0 });
  }, []);

  const [page = 'overview', a, b] = route;
  const tabs: [string, string][] = [
    ['overview', 'Overview'],
    ['checks', 'Checks'],
    ['findings', 'Findings'],
    ['how', 'How it works'],
  ];
  if (live) tabs.push(['live', 'Live x-ray']);

  return (
    <>
      <header className="site-header">
        <div className="site-header-inner">
          <a
            className="brand"
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              navigate('#/');
            }}
          >
            <span className="brand-mark" aria-hidden="true">
              ▚
            </span>
            CardDemo screen check
          </a>
          <nav className="tabs" aria-label="Sections">
            {tabs.map(([key, label]) => (
              <a
                key={key}
                href={`#/${key === 'overview' ? '' : key}`}
                className={page === key ? 'active' : ''}
                aria-current={page === key ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`#/${key === 'overview' ? '' : key}`);
                }}
              >
                {label}
              </a>
            ))}
          </nav>
          <span className="header-links">
            <a href={THIS_REPO}>Repository</a>
            <a href={UPSTREAM_REPO}>The release</a>
          </span>
        </div>
      </header>
      <main className="site-main">
        {error ? <p className="error-text page">The recorded results could not be loaded: {error}</p> : null}
        {!results && !error ? <p className="muted page">Loading the recorded run.</p> : null}
        {results && page === 'overview' ? <OverviewView results={results} navigate={navigate} /> : null}
        {results && page === 'checks' ? <ChecksView results={results} program={a} id={b} navigate={navigate} /> : null}
        {results && page === 'findings' ? <FindingsView results={results} navigate={navigate} /> : null}
        {page === 'how' ? <HowView /> : null}
        {page === 'live' && live ? <LiveView info={live} /> : null}
      </main>
      <footer className="site-footer">
        <p>
          An independent project by Robin Zhong. Not affiliated with Mechanical Orchard or AWS.{' '}
          {results ? (
            <>
              Checks recorded {new Date(results.generatedAt).toISOString().slice(0, 10)} against <code>{String(results.instance.upstream ?? '').slice(0, 10)}</code>.
            </>
          ) : null}
        </p>
      </footer>
    </>
  );
}
