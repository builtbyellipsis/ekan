import React from 'react';
import { TEAM_MEMBERS } from '../data/ekanBriefData';

interface TeamAndFooterProps {
  onNavigate: (to: string) => void;
}

export const TeamSection: React.FC = () => {
  return (
    <section id="team" className="team-section" aria-label="Team">
      <div className="wrap">
        <span className="eyebrow" style={{ color: 'var(--ice-teal)' }}>
          TEAM
        </span>
        <h2 className="display section-heading-lg">
          The builders behind the{' '}
          <span className="serif-italic" style={{ color: 'var(--champagne)' }}>
            virtual prototype.
          </span>
        </h2>

        <div className="team-grid">
          {TEAM_MEMBERS.map((member) => (
            <article key={member.name} className="glass" style={{ padding: '1.45rem' }}>
              <span className="eyebrow" style={{ color: 'var(--champagne)', fontSize: '0.62rem' }}>
                {member.role}
              </span>
              <h3 className="display" style={{ margin: '0.45rem 0 0.65rem', fontSize: '1.18rem' }}>
                {member.name}
              </h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--paper-soft)' }}>
                {member.contribution}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export const CompactFooter: React.FC<TeamAndFooterProps> = ({ onNavigate }) => {
  const handle = (e: React.MouseEvent, to: string) => {
    e.preventDefault();
    onNavigate(to);
  };

  return (
    <footer className="compact-footer">
      <div className="wrap">
        <div className="footer-row">
          <div>
            <strong className="display" style={{ fontSize: '1.05rem', letterSpacing: '0.03em' }}>
              EKAN
            </strong>
            <span className="serif-italic" style={{ marginLeft: '0.75rem', fontSize: '1rem', color: 'var(--champagne)' }}>
              A cue for the next step.
            </span>
          </div>

          <nav className="footer-nav" aria-label="Footer navigation">
            <a href="/#overview" onClick={(e) => handle(e, '/#overview')}>
              Overview
            </a>
            <a href="/problem" onClick={(e) => handle(e, '/problem')}>
              The Problem
            </a>
            <a href="/#ekan-today" onClick={(e) => handle(e, '/#ekan-today')}>
              EKAN Today
            </a>
            <a href="/#team" onClick={(e) => handle(e, '/#team')}>
              Team
            </a>
            <a href="/#inside-ekan" onClick={(e) => handle(e, '/#inside-ekan')}>
              Credits
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
};
