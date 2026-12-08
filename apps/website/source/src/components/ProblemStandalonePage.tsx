import React, { useState } from 'react';
import { ArrowDown, ArrowRight, PlayCircle } from 'lucide-react';
import { PROBLEM_CARDS } from '../data/ekanBriefData';
import { ProblemDoodle } from './ProblemDoodles';

interface ProblemStandalonePageProps {
  onNavigate: (to: string) => void;
}

export const ProblemStandalonePage: React.FC<ProblemStandalonePageProps> = ({
  onNavigate,
}) => {
  const [videoError, setVideoError] = useState(false);

  return (
    <main id="main-content" className="problem-section" style={{ paddingTop: '6.5rem', minHeight: '100svh' }}>
      <div className="wrap">
        <span className="eyebrow" style={{ color: 'var(--teal-deep)' }}>
          EKAN · PROBLEM STORY (/problem)
        </span>
        <h1 className="display section-heading-lg" style={{ maxWidth: '780px' }}>
          When walking becomes{' '}
          <span className="serif-italic" style={{ color: 'var(--amber-deep)' }}>
            difficult.
          </span>
        </h1>
        <p className="lead" style={{ margin: '0 0 1.25rem', maxWidth: '64ch', color: 'var(--alabaster-muted)' }}>
          Four everyday mobility challenges shape every sensor, cue, and hardware choice inside
          EKAN.
        </p>

        <div className="problem-video-slot" role="region" aria-label="Problem story video slot">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <PlayCircle size={26} color="#0f766e" aria-hidden="true" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                {videoError
                  ? 'Story video unavailable — illustrated guide ready below'
                  : 'Problem Story Video Slot'}
              </div>
              <div style={{ fontSize: '0.84rem', color: 'var(--alabaster-muted)' }}>
                When the story video is added at this route, it mounts above these cards and
                reveals them as playback finishes.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            <a href="#problem-cards" className="btn-secondary-light">
              <span>Read the Problems</span>
              <ArrowDown size={15} />
            </a>
            {!videoError && (
              <button
                type="button"
                className="btn-secondary-light"
                style={{ fontSize: '0.78rem' }}
                onClick={() => setVideoError(true)}
              >
                Simulate player fallback
              </button>
            )}
          </div>
        </div>

        <div id="problem-cards" className="problem-page-grid">
          {PROBLEM_CARDS.map((card, idx) => (
            <article key={card.id} className="paper-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="eyebrow" style={{ color: 'var(--amber-deep)' }}>
                  0{idx + 1} · CHALLENGE
                </span>
              </div>

              <div className="doodle-box">
                <ProblemDoodle id={card.id} />
              </div>

              <div>
                <h2 className="display" style={{ margin: '0 0 0.55rem', fontSize: '1.45rem' }}>
                  {card.title}
                </h2>
                <p style={{ margin: '0 0 0.65rem', fontSize: '0.95rem', color: 'var(--alabaster-ink)' }}>
                  {card.fullText}
                </p>
                <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--alabaster-muted)' }}>
                  {card.detailNote}
                </p>
              </div>
            </article>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', alignItems: 'center' }}>
          <a
            href="/#features"
            className="btn-primary-light"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/#features');
            }}
          >
            <span>See How EKAN Is Designed to Help</span>
            <ArrowRight size={16} />
          </a>
          <a
            href="/#overview"
            className="btn-secondary-light"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/#overview');
            }}
          >
            Back to Overview
          </a>
        </div>
      </div>
    </main>
  );
};
