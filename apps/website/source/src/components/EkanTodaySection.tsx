import React from 'react';
import { MILESTONES } from '../data/ekanBriefData';
import { GlbPreviewCanvas } from './GlbPreviewCanvas';

interface EkanTodaySectionProps {
  onNavigate: (to: string) => void;
}

export const EkanTodaySection: React.FC<EkanTodaySectionProps> = ({ onNavigate }) => {
  return (
    <section id="ekan-today" className="today-section" aria-label="EKAN Today">
      <div className="wrap">
        <span className="eyebrow" style={{ color: 'var(--teal-deep)' }}>
          Current stage · Virtual prototype
        </span>
        <h2 className="display section-heading-lg">
          EKAN{' '}
          <span className="serif-italic" style={{ color: 'var(--amber-deep)' }}>
            Today.
          </span>
        </h2>
        <p className="lead" style={{ margin: 0, maxWidth: '66ch', color: 'var(--alabaster-muted)' }}>
          EKAN’s cane assembly, component placement, and proposed system connections are documented
          in a virtual prototype. The next milestone is a bench build that shows whether the
          sensors, controller, and cue outputs can work together.
        </p>

        <div className="timeline-list">
          {MILESTONES.map((m) => {
            const isCurrent = m.state === 'current';
            return (
              <article
                key={m.num}
                className={`milestone-card ${isCurrent ? 'milestone-card--current' : ''}`}
              >
                <span
                  className={`milestone-dot ${
                    m.state === 'done'
                      ? 'milestone-dot--done'
                      : isCurrent
                        ? 'milestone-dot--current'
                        : ''
                  }`}
                  aria-hidden="true"
                />

                <div className={isCurrent ? 'milestone-current-grid' : undefined}>
                  <div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.65rem', marginBottom: '0.55rem' }}>
                      <span
                        className="mono-tag"
                        style={{
                          color: isCurrent
                            ? 'var(--amber-deep)'
                            : m.state === 'done'
                              ? 'var(--teal-deep)'
                              : 'var(--alabaster-muted)',
                        }}
                      >
                        {m.num} · {m.statusLabel}
                      </span>
                      {isCurrent && (
                        <span
                          className="mono-tag"
                          style={{
                            background: 'var(--amber-deep)',
                            color: '#ffffff',
                            padding: '0.22rem 0.62rem',
                            borderRadius: '999px',
                            fontWeight: 700,
                          }}
                        >
                          You are here
                        </span>
                      )}
                    </div>

                    <h3 className="display" style={{ margin: '0 0 0.7rem', fontSize: '1.35rem' }}>
                      {m.title}
                    </h3>

                    <div className="milestone-meta-grid">
                      <div>
                        <div className="mono-tag" style={{ fontSize: '0.58rem', color: 'var(--alabaster-muted)' }}>
                          {m.state === 'done' || isCurrent ? 'What was achieved' : 'What will be built'}
                        </div>
                        <p style={{ margin: '0.25rem 0 0', color: 'var(--alabaster-ink)' }}>
                          {m.achievedOrBuilt}
                        </p>
                      </div>
                      <div>
                        <div className="mono-tag" style={{ fontSize: '0.58rem', color: 'var(--alabaster-muted)' }}>
                          What you can see or verify
                        </div>
                        <p style={{ margin: '0.25rem 0 0', color: 'var(--alabaster-ink)' }}>
                          {m.verifyText}
                        </p>
                      </div>
                      <div>
                        <div className="mono-tag" style={{ fontSize: '0.58rem', color: 'var(--alabaster-muted)' }}>
                          Before moving forward
                        </div>
                        <p style={{ margin: '0.25rem 0 0', color: 'var(--alabaster-ink)' }}>
                          {m.gateText}
                        </p>
                      </div>
                    </div>

                    {m.links && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', marginTop: '1rem' }}>
                        {m.links.map((lk) => (
                          <a
                            key={lk.to}
                            href={lk.to}
                            className="btn-secondary-light"
                            style={{ padding: '0.42rem 0.9rem', fontSize: '0.78rem' }}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigate(lk.to);
                            }}
                          >
                            {lk.label} →
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  {isCurrent && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '0.65rem' }}>
                      <figure style={{ margin: 0, borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--alabaster-line)', background: '#0b0e11' }}>
                        <GlbPreviewCanvas variant="milestone" height="270px" />
                        <figcaption className="mono-tag" style={{ fontSize: '0.58rem', padding: '0.45rem 0.7rem', borderTop: '1px solid var(--hairline-dark)', color: 'var(--paper-soft)', display: 'flex', justifyContent: 'space-between' }}>
                          <span>EKAN.glb · 16 Sub-Assemblies</span>
                          <span style={{ color: 'var(--champagne)' }}>Exploded CAD View</span>
                        </figcaption>
                      </figure>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
