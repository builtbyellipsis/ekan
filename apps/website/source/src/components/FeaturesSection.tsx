import React from 'react';
import { Wrench } from 'lucide-react';
import { FEATURES_DATA, PartId } from '../data/ekanBriefData';
import { FeatureVisual } from './FeatureVisuals';

interface FeaturesSectionProps {
  onViewParts: (parts: PartId[]) => void;
}

export const FeaturesSection: React.FC<FeaturesSectionProps> = ({ onViewParts }) => {
  return (
    <section id="features" className="features-section" aria-label="Features">
      <div className="wrap">
        <span className="eyebrow" style={{ color: 'var(--ice-teal)' }}>
          PROPOSED FEATURES
        </span>
        <h2 className="display section-heading-lg">
          Six capabilities designed around{' '}
          <span className="serif-italic" style={{ color: 'var(--champagne)' }}>
            real steps.
          </span>
        </h2>
        <p className="lead" style={{ margin: 0, maxWidth: '62ch', color: 'var(--paper-soft)' }}>
          Every capability below specifies the mobility challenge it addresses, why it is needed,
          how EKAN proposes to implement it, and which parts inside the cane carry it out.
        </p>

        <div className="features-grid">
          {FEATURES_DATA.map((feat) => (
            <article key={feat.id} className="feature-card">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  <span
                    className={`feature-status-pill ${
                      feat.status === 'Modeled in CAD' ? 'feature-status-pill--cad' : ''
                    }`}
                  >
                    Status: {feat.status}
                  </span>
                </div>

                <h3 className="display" style={{ margin: '0 0 0.85rem', fontSize: '1.22rem', lineHeight: 1.15 }}>
                  {feat.title}
                </h3>

                <div className="feature-qa">
                  <div>
                    <strong>Addresses:</strong> {feat.addresses}
                  </div>
                  <div>
                    <strong>Why needed:</strong> {feat.whyNeeded}
                  </div>
                  <div>
                    <strong>How EKAN does it:</strong> {feat.howEkanDoesIt}
                  </div>
                </div>
              </div>

              <div>
                <div className="feature-visual-box" style={{ marginBottom: '0.85rem' }}>
                  <FeatureVisual id={feat.id} />
                </div>

                <button
                  type="button"
                  className="btn-secondary-dark"
                  style={{ width: '100%', padding: '0.55rem 1rem', fontSize: '0.8rem' }}
                  onClick={() => onViewParts(feat.relatedParts)}
                >
                  <Wrench size={14} />
                  <span>View Parts</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
