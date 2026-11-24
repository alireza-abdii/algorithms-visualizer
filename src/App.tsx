import type { CSSProperties } from 'react';

interface DomainSummary {
  title: string;
  repoCount: number;
  addedCount: number;
  stage: string;
}

const DOMAINS: readonly DomainSummary[] = [
  { title: 'Sorting Algorithms', repoCount: 5, addedCount: 4, stage: 'ArrayBarStage' },
  { title: 'Searching Algorithms', repoCount: 12, addedCount: 3, stage: 'MemoryCell / Graph / String' },
  { title: 'Data Structures', repoCount: 3, addedCount: 7, stage: 'Linear / Tree / Hash' },
  { title: 'Algorithmic Problems', repoCount: 36, addedCount: 6, stage: 'Graph / DP Matrix / Geometry' },
];

const shellStyle: CSSProperties = {
  minHeight: '100vh',
  backgroundColor: '#090A0D',
  color: '#F3F4F6',
  fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '32px 20px',
  margin: 0,
};

const panelStyle: CSSProperties = {
  width: '100%',
  maxWidth: '760px',
  backgroundColor: '#101217',
  border: '1px solid rgba(255, 255, 255, 0.08)',
  borderRadius: '14px',
  padding: '28px',
};

const monoStyle: CSSProperties = {
  fontFamily: "'JetBrains Mono', monospace",
  fontVariantNumeric: 'tabular-nums',
};

export function App() {
  const totalRepo = DOMAINS.reduce((sum, domain) => sum + domain.repoCount, 0);
  const totalAdded = DOMAINS.reduce((sum, domain) => sum + domain.addedCount, 0);

  return (
    <main style={shellStyle}>
      <section style={panelStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <span
            style={{
              ...monoStyle,
              fontSize: '12px',
              color: '#38BDF8',
              backgroundColor: 'rgba(56, 189, 248, 0.1)',
              border: '1px solid rgba(56, 189, 248, 0.25)',
              borderRadius: '9999px',
              padding: '4px 10px',
            }}
          >
            STEP 01 · FOUNDATION SCAFFOLDED
          </span>
          <span style={{ ...monoStyle, fontSize: '12px', color: '#9CA3AF' }}>
            React 19 + TypeScript Strict + Vite
          </span>
        </div>

        <h1 style={{ fontSize: '28px', fontWeight: 700, letterSpacing: '-0.025em', margin: '18px 0 8px' }}>
          AlgoStudio
        </h1>
        <p style={{ color: '#9CA3AF', fontSize: '15px', lineHeight: 1.6, margin: '0 0 24px' }}>
          Interactive Algorithm &amp; Data Structure Visualizer built from{' '}
          <code style={{ ...monoStyle, color: '#F3F4F6' }}>alireza-abdii/algorithms-with-js</code> ({totalRepo}{' '}
          repository files) plus {totalAdded} curriculum additions ({totalRepo + totalAdded} total visualizers).
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          {DOMAINS.map((domain) => (
            <article
              key={domain.title}
              style={{
                backgroundColor: '#161920',
                border: '1px solid rgba(255, 255, 255, 0.07)',
                borderRadius: '10px',
                padding: '14px 16px',
              }}
            >
              <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '6px' }}>{domain.title}</div>
              <div style={{ ...monoStyle, fontSize: '12px', color: '#34D399' }}>
                {domain.repoCount + domain.addedCount} visualizers ({domain.repoCount} repo + {domain.addedCount} added)
              </div>
              <div style={{ ...monoStyle, fontSize: '11px', color: '#646B78', marginTop: '6px' }}>
                {domain.stage}
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
