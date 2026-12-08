import React from 'react';
import { ArrowDownRight, ArrowRight } from 'lucide-react';
import { GlbPreviewCanvas } from './GlbPreviewCanvas';

interface OverviewSectionProps {
  onNavigate: (to: string) => void;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({ onNavigate }) => {
  return (
    <section id="overview" className="overview-section" aria-label="Overview">
      <div className="wrap">
        <div className="overview-grid">
          <div>
            <span className="status-badge">Virtual prototype</span>
            <h1 className="display overview-title">
              A cue for the{' '}
              <span className="serif-italic" style={{ color: 'var(--champagne)' }}>
                next step.
              </span>
            </h1>
            <p className="lead overview-copy">
              EKAN is a walking-cane prototype designed to provide personalized stepping cues and
              support for people living with Parkinson’s.
            </p>
            <div className="overview-actions">
              <a
                href="/#inside-ekan"
                className="btn-primary"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/#inside-ekan');
                }}
              >
                <span>Explore the Cane</span>
                <ArrowDownRight size={16} />
              </a>
              <a
                href="/problem"
                className="btn-secondary-dark"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/problem');
                }}
              >
                <span>Understand the Problem</span>
                <ArrowRight size={16} />
              </a>
            </div>
          </div>

          <figure className="overview-render-frame" style={{ margin: 0 }}>
            <div style={{ width: '100%' }}>
              <GlbPreviewCanvas variant="overview" height="clamp(360px, 60vh, 560px)" />
            </div>
            <figcaption className="overview-render-caption">
              <span>ASSEMBLED EKAN.GLB · SIDE STUDIO LIGHTING</span>
              <span style={{ color: 'var(--champagne)' }}>DRAG TO ORBIT · STEPPING LINE</span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
};
