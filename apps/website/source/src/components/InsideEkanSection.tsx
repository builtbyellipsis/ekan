import React, { useRef, useState } from 'react';
import { Eye, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { EKAN_PARTS, EkanPart, PartId } from '../data/ekanBriefData';
import { ConceptWiringDiagram } from './ConceptWiringDiagram';
import { ExplodedCane3D, ExplodedCaneHandle } from './ExplodedCane3D';

interface InsideEkanSectionProps {
  selectedPart: PartId;
  highlightedParts: PartId[];
  onSelectPart: (partId: PartId) => void;
}

const BOM_CATEGORIES: EkanPart['category'][] = [
  'Cane & Enclosure',
  'Sensing',
  'Compute',
  'Cue Outputs',
  'Power',
  'Wearable',
];

export const InsideEkanSection: React.FC<InsideEkanSectionProps> = ({
  selectedPart,
  highlightedParts,
  onSelectPart,
}) => {
  const [explode, setExplode] = useState(0);
  const [xrayShells, setXrayShells] = useState(false);
  const viewerRef = useRef<ExplodedCaneHandle | null>(null);

  const activePart = EKAN_PARTS.find((p) => p.id === selectedPart) ?? EKAN_PARTS[0];

  const pricedTotal = EKAN_PARTS.reduce(
    (sum, p) => (p.unitPriceUsd !== null ? sum + p.qty * p.unitPriceUsd : sum),
    0
  );
  const tbdCount = EKAN_PARTS.filter((p) => p.unitPriceUsd === null).length;

  return (
    <section id="inside-ekan" className="inside-section" aria-label="Inside EKAN">
      <div className="wrap">
        <span className="eyebrow" style={{ color: 'var(--ice-teal)' }}>
          INSIDE EKAN
        </span>
        <h2 className="display section-heading-lg">
          Exploded architecture, parts &{' '}
          <span className="serif-italic" style={{ color: 'var(--champagne)' }}>
            concept wiring.
          </span>
        </h2>
        <p className="lead" style={{ margin: 0, maxWidth: '64ch', color: 'var(--paper-soft)' }}>
          Inspect the 16-part Blender CAD assembly (EKAN.glb) or drag the explode slider to
          separate the outer shells from the internal electronics. Selecting any part in the 3D
          model, parts list, BOM table, or wiring diagram keeps all three synchronized.
        </p>

        <div className="inside-stack">
          <div className="workbench-panel">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
              <h3 className="display" style={{ margin: 0, fontSize: '1.35rem' }}>
                01 · Exploded 3D Model (EKAN.glb) & Wearable Node
              </h3>
              {highlightedParts.length > 1 && (
                <span className="status-badge">
                  Highlighting {highlightedParts.length} related parts
                </span>
              )}
            </div>

            <div className="exploded-layout">
              <div>
                <ExplodedCane3D
                  ref={viewerRef}
                  explode={explode}
                  xrayShells={xrayShells}
                  selectedPart={selectedPart}
                  highlightedParts={highlightedParts}
                  onSelectPart={onSelectPart}
                />

                <div className="viewer-toolbar">
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: '1 1 220px' }}>
                    <span className="mono-tag">Explode {Math.round(explode * 100)}%</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={explode}
                      onChange={(e) => setExplode(parseFloat(e.target.value))}
                      aria-label="Explode cane assembly"
                      style={{ flex: 1, accentColor: '#e2b478' }}
                    />
                  </label>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    <button
                      type="button"
                      className="btn-secondary-dark"
                      style={{
                        padding: '0.45rem 0.78rem',
                        fontSize: '0.74rem',
                        borderColor: xrayShells ? 'var(--ice-teal)' : undefined,
                        color: xrayShells ? 'var(--ice-teal)' : undefined,
                      }}
                      onClick={() => setXrayShells((v) => !v)}
                      aria-pressed={xrayShells}
                    >
                      <Eye size={14} />
                      <span>X-Ray Shells</span>
                    </button>
                    <button
                      type="button"
                      className="btn-secondary-dark"
                      style={{ padding: '0.45rem 0.75rem' }}
                      onClick={() => viewerRef.current?.zoomIn()}
                      aria-label="Zoom in 3D cane"
                    >
                      <ZoomIn size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-secondary-dark"
                      style={{ padding: '0.45rem 0.75rem' }}
                      onClick={() => viewerRef.current?.zoomOut()}
                      aria-label="Zoom out 3D cane"
                    >
                      <ZoomOut size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-secondary-dark"
                      style={{ padding: '0.45rem 0.85rem', fontSize: '0.76rem' }}
                      onClick={() => {
                        setExplode(0);
                        setXrayShells(false);
                        viewerRef.current?.resetView();
                      }}
                    >
                      <RotateCcw size={14} />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <div className="part-inspector-card">
                  <span className="eyebrow" style={{ color: 'var(--champagne)' }}>
                    {activePart.category}
                  </span>
                  <h4 className="display" style={{ margin: '0.35rem 0 0.75rem', fontSize: '1.35rem' }}>
                    {activePart.name}
                  </h4>

                  {activePart.id === 'wearable_sensor' && (
                    <div
                      style={{
                        marginBottom: '0.85rem',
                        padding: '0.65rem',
                        borderRadius: '12px',
                        border: '1px solid rgba(94,234,212,0.32)',
                        background: 'rgba(94,234,212,0.08)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                      }}
                    >
                      <svg viewBox="0 0 64 48" style={{ width: 54, height: 40, flexShrink: 0 }} fill="none" aria-label="Wearable motion sensor clip illustration">
                        <rect x="14" y="6" width="28" height="36" rx="6" fill="#12171d" stroke="#5eead4" strokeWidth="2" />
                        <path d="M42 14 H50 V34 H42" stroke="#f3efe7" strokeWidth="2" />
                        <circle cx="28" cy="24" r="4" fill="#5eead4" />
                      </svg>
                      <span style={{ fontSize: '0.78rem', color: 'var(--paper-soft)' }}>
                        Separate waist/ankle BLE IMU clip streaming synchronized body motion beside
                        the cane.
                      </span>
                    </div>
                  )}

                  <dl style={{ margin: 0, display: 'grid', gap: '0.55rem', fontSize: '0.86rem' }}>
                    <div>
                      <dt className="mono-tag" style={{ color: 'var(--paper-mute)', fontSize: '0.6rem' }}>Location</dt>
                      <dd style={{ margin: '0.1rem 0 0' }}>{activePart.location}</dd>
                    </div>
                    <div>
                      <dt className="mono-tag" style={{ color: 'var(--paper-mute)', fontSize: '0.6rem' }}>Purpose</dt>
                      <dd style={{ margin: '0.1rem 0 0' }}>{activePart.purpose}</dd>
                    </div>
                    <div>
                      <dt className="mono-tag" style={{ color: 'var(--paper-mute)', fontSize: '0.6rem' }}>Why it’s needed</dt>
                      <dd style={{ margin: '0.1rem 0 0' }}>{activePart.whyNeeded}</dd>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.4rem', borderTop: '1px solid var(--hairline-dark)' }}>
                      <div>
                        <dt className="mono-tag" style={{ color: 'var(--paper-mute)', fontSize: '0.6rem' }}>Estimated price</dt>
                        <dd style={{ margin: '0.1rem 0 0', fontWeight: 700, color: 'var(--champagne)' }}>
                          {activePart.unitPriceUsd !== null ? `$${activePart.unitPriceUsd}` : 'TBD'}
                        </dd>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <dt className="mono-tag" style={{ color: 'var(--paper-mute)', fontSize: '0.6rem' }}>Related features</dt>
                        <dd style={{ margin: '0.1rem 0 0', fontSize: '0.78rem', color: 'var(--paper-soft)' }}>
                          {activePart.relatedFeatures.slice(0, 2).join(' · ')}
                        </dd>
                      </div>
                    </div>
                  </dl>
                </div>

                <div className="parts-chip-list" role="group" aria-label="Select EKAN part">
                  {EKAN_PARTS.map((p) => {
                    const isSel = p.id === selectedPart;
                    const isHi = highlightedParts.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`part-chip ${isSel || isHi ? 'part-chip--selected' : ''}`}
                        onClick={() => onSelectPart(p.id)}
                      >
                        <div style={{ fontSize: '0.76rem', fontWeight: 600 }}>{p.name}</div>
                        <div className="mono-tag" style={{ fontSize: '0.58rem', color: 'var(--paper-mute)', marginTop: '0.15rem' }}>
                          {p.unitPriceUsd !== null ? `$${p.unitPriceUsd}` : 'TBD'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="workbench-panel">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: '1rem' }}>
              <h3 className="display" style={{ margin: 0, fontSize: '1.35rem' }}>
                02 · Parts & Cost Breakdown
              </h3>
              <span className="mono-tag" style={{ color: 'var(--champagne)' }}>
                Total for priced parts: ${pricedTotal} ({tbdCount} items TBD)
              </span>
            </div>

            <div className="bom-table-wrap">
              <table className="bom-table">
                <thead>
                  <tr>
                    <th>Part</th>
                    <th>Qty</th>
                    <th>Est. Unit Price</th>
                    <th>Subtotal</th>
                    <th>Source / Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {BOM_CATEGORIES.map((category) => {
                    const items = EKAN_PARTS.filter((p) => p.category === category);
                    return (
                      <React.Fragment key={category}>
                        <tr className="bom-group-row">
                          <td colSpan={5}>{category}</td>
                        </tr>
                        {items.map((p) => {
                          const isSel = p.id === selectedPart || highlightedParts.includes(p.id);
                          const unit = p.unitPriceUsd !== null ? `$${p.unitPriceUsd}` : 'TBD';
                          const sub = p.unitPriceUsd !== null ? `$${p.qty * p.unitPriceUsd}` : 'TBD';
                          return (
                            <tr
                              key={p.id}
                              className={`bom-row ${isSel ? 'bom-row--selected' : ''}`}
                              onClick={() => onSelectPart(p.id)}
                            >
                              <td style={{ fontWeight: 600 }}>{p.name}</td>
                              <td>{p.qty}</td>
                              <td>{unit}</td>
                              <td>{sub}</td>
                              <td style={{ color: 'var(--paper-soft)' }}>{p.source}</td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="workbench-panel">
            <h3 className="display" style={{ margin: '0 0 0.35rem', fontSize: '1.35rem' }}>
              03 · Concept Wiring
            </h3>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--paper-soft)' }}>
              Proposed power, sensor data, and cue output paths. Click any block or part to trace
              what each line carries.
            </p>
            <ConceptWiringDiagram selectedPart={selectedPart} onSelectPart={onSelectPart} />
          </div>
        </div>
      </div>
    </section>
  );
};
