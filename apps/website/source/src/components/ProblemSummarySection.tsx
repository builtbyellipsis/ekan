import React from 'react';
import { ArrowRight } from 'lucide-react';
import { PROBLEM_CARDS } from '../data/ekanBriefData';
import { ProblemDoodle } from './ProblemDoodles';

interface ProblemSummaryProps {
  onNavigate: (to: string) => void;
}

export const ProblemSummarySection: React.FC<ProblemSummaryProps> = ({ onNavigate }) => {
  return (
    <section id="problem" className="problem-section" aria-label="Problem summary">
      <div className="wrap">
        <span className="eyebrow" style={{ color: 'var(--teal-deep)' }}>
          THE PROBLEM
        </span>
        <h2 className="display section-heading-lg">
          When walking becomes{' '}
          <span className="serif-italic" style={{ color: 'var(--amber-deep)' }}>
            difficult.
          </span>
        </h2>
        <p className="lead" style={{ margin: 0, maxWidth: '58ch', color: 'var(--alabaster-muted)' }}>
          Parkinson’s affects stride initiation, doorways, balance, and day-to-day walking rhythm in
          distinct ways that a single generic alert cannot solve.
        </p>

        <div className="problem-summary-grid">
          {PROBLEM_CARDS.map((card) => (
            <article key={card.id} className="paper-card">
              <div className="doodle-box">
                <ProblemDoodle id={card.id} compact />
              </div>
              <div>
                <h3 className="display" style={{ margin: '0 0 0.35rem', fontSize: '1.15rem' }}>
                  {card.title}
                </h3>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--alabaster-muted)' }}>
                  {card.shortCaption}
                </p>
              </div>
            </article>
          ))}
        </div>

        <a
          href="/problem"
          className="btn-primary-light"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/problem');
          }}
        >
          <span>Explore the Problem</span>
          <ArrowRight size={16} />
        </a>
      </div>
    </section>
  );
};
