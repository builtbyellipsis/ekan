import React from 'react';
import { EKAN_PARTS, PartId, WireType } from '../data/ekanBriefData';

interface ConceptWiringDiagramProps {
  selectedPart: PartId;
  onSelectPart: (partId: PartId) => void;
}

interface WireEdge {
  id: string;
  from: PartId;
  to: PartId;
  type: WireType;
  d: string;
}

const NODE_POS: Partial<Record<PartId, { x: number; y: number; title: string; sub: string }>> = {
  '12': { x: 24, y: 28, title: '12 · 18650 Battery', sub: '3.7V Cell' },
  '09': { x: 170, y: 28, title: '09 · TP4056 Charger', sub: 'USB-C 4.2V' },
  '10': { x: 170, y: 102, title: '10 · MT3608 Boost', sub: '5V Rail' },
  '04': { x: 24, y: 120, title: '04 · FSR-402 Pad', sub: 'Grip Force' },
  '13': { x: 24, y: 184, title: '13 · VL53L0X ToF', sub: 'I²C Distance' },
  '14': { x: 24, y: 248, title: '14 · MPU-6050 IMU', sub: 'I²C Cane IMU' },
  wearable_sensor: { x: 170, y: 248, title: 'Wearable Clip', sub: 'BLE Body IMU' },
  '08': { x: 325, y: 138, title: '08 · ESP32 Board', sub: 'Main Controller' },
  '15': { x: 482, y: 42, title: '15 · Green Laser', sub: 'Visual Cue' },
  '05': { x: 482, y: 138, title: '05 · 10mm Motor', sub: 'Grip Haptics' },
  buzzer: { x: 482, y: 234, title: 'Audio Buzzer', sub: 'Beat & Alert' },
};

const WIRE_EDGES: WireEdge[] = [
  { id: 'pwr-chg', from: '09', to: '12', type: 'power', d: 'M170 52 L149 52' },
  { id: 'pwr-bat', from: '12', to: '10', type: 'power', d: 'M86 76 C 86 116, 128 124, 170 124' },
  { id: 'pwr-mcu', from: '10', to: '08', type: 'power', d: 'M295 124 C 310 124, 310 152, 325 152' },
  { id: 'pwr-las', from: '10', to: '15', type: 'power', d: 'M295 112 C 390 112, 415 58, 482 58' },
  { id: 'data-fsr', from: '04', to: '08', type: 'data', d: 'M149 144 C 240 144, 240 154, 325 154' },
  { id: 'data-tof', from: '13', to: '08', type: 'data', d: 'M149 208 C 250 208, 250 166, 325 166' },
  { id: 'data-imu', from: '14', to: '08', type: 'data', d: 'M149 272 C 265 272, 275 178, 325 178' },
  { id: 'data-wear', from: 'wearable_sensor', to: '08', type: 'data', d: 'M295 272 C 350 272, 365 210, 385 190' },
  { id: 'cue-las', from: '08', to: '15', type: 'cue', d: 'M450 152 C 468 152, 466 70, 482 70' },
  { id: 'cue-mot', from: '08', to: '05', type: 'cue', d: 'M450 164 L482 164' },
  { id: 'cue-buz', from: '08', to: 'buzzer', type: 'cue', d: 'M450 176 C 468 176, 466 258, 482 258' },
];

export const ConceptWiringDiagram: React.FC<ConceptWiringDiagramProps> = ({
  selectedPart,
  onSelectPart,
}) => {
  const part = EKAN_PARTS.find((p) => p.id === selectedPart) ?? EKAN_PARTS[0];

  const activeEdges = WIRE_EDGES.filter(
    (e) => e.from === selectedPart || e.to === selectedPart
  );

  return (
    <div className="wiring-grid">
      <div>
        <div className="wiring-legend">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ width: 24, height: 3, background: 'var(--wire-power)' }} />
            Power (Solid)
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ width: 24, height: 0, borderTop: '3px dashed var(--wire-data)' }} />
            Sensor Data (Dashed)
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            <span style={{ width: 24, height: 0, borderTop: '3px dotted var(--wire-cue)' }} />
            Cue Outputs (Dotted)
          </span>
        </div>

        <svg
          viewBox="0 0 632 320"
          style={{
            width: '100%',
            height: 'auto',
            borderRadius: '14px',
            border: '1px solid var(--hairline-dark)',
            background: '#0b0e11',
          }}
          role="img"
          aria-label="EKAN concept wiring diagram showing Power, Sensor Data, and Cue Output paths"
        >
          {WIRE_EDGES.map((edge) => {
            const isActive =
              activeEdges.length === 0 ||
              edge.from === selectedPart ||
              edge.to === selectedPart;
            const color =
              edge.type === 'power'
                ? '#e2b478'
                : edge.type === 'data'
                  ? '#5eead4'
                  : '#f07b4b';
            const dash =
              edge.type === 'power'
                ? undefined
                : edge.type === 'data'
                  ? '7 5'
                  : '2 5';
            return (
              <path
                key={edge.id}
                d={edge.d}
                fill="none"
                stroke={color}
                strokeWidth={isActive ? 2.8 : 1.4}
                strokeDasharray={dash}
                strokeLinecap="round"
                opacity={isActive ? 1 : 0.22}
              />
            );
          })}

          {(Object.keys(NODE_POS) as PartId[]).map((pid) => {
            const node = NODE_POS[pid]!;
            const isSelected = pid === selectedPart;
            const isConnected = activeEdges.some((e) => e.from === pid || e.to === pid);
            return (
              <g
                key={pid}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelectPart(pid)}
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width="125"
                  height="48"
                  rx="10"
                  fill={isSelected ? '#241e14' : '#12171d'}
                  stroke={
                    isSelected
                      ? '#e2b478'
                      : isConnected
                        ? 'rgba(94,234,212,0.55)'
                        : 'rgba(243,239,231,0.16)'
                  }
                  strokeWidth={isSelected ? 2.2 : 1.2}
                />
                <text
                  x={node.x + 10}
                  y={node.y + 21}
                  fill="#f3efe7"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="sans-serif"
                >
                  {node.title}
                </text>
                <text
                  x={node.x + 10}
                  y={node.y + 36}
                  fill="rgba(243,239,231,0.6)"
                  fontSize="8.5"
                  fontFamily="monospace"
                >
                  {node.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="part-inspector-card">
        <span className="eyebrow" style={{ color: 'var(--champagne)' }}>
          SELECTED CONNECTION PATHS
        </span>
        <h4 className="display" style={{ margin: '0.4rem 0 0.75rem', fontSize: '1.15rem' }}>
          {part.name}
        </h4>

        {part.wireConnections.length === 0 ? (
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--paper-soft)' }}>
            Mechanical / structural sub-assembly — carries physical load and houses electronics
            rather than active electrical signal routing.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {part.wireConnections.map((conn) => (
              <div
                key={conn.pathLabel}
                style={{
                  padding: '0.65rem 0.8rem',
                  borderRadius: '10px',
                  background: 'rgba(243,239,231,0.04)',
                  borderLeft: `3px solid ${
                    conn.type === 'power'
                      ? 'var(--wire-power)'
                      : conn.type === 'data'
                        ? 'var(--wire-data)'
                        : 'var(--wire-cue)'
                  }`,
                }}
              >
                <div className="mono-tag" style={{ fontSize: '0.62rem', opacity: 0.75 }}>
                  {conn.type.toUpperCase()} · {conn.pathLabel}
                </div>
                <div style={{ fontSize: '0.86rem', marginTop: '0.2rem' }}>{conn.carries}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
