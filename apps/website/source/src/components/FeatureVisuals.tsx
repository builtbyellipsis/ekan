import React from 'react';

interface FeatureVisualProps {
  id: string;
}

export const FeatureVisual: React.FC<FeatureVisualProps> = ({ id }) => {
  if (id === 'cue-selection') {
    return (
      <svg viewBox="0 0 280 108" style={{ width: '100%', height: 108 }} fill="none" aria-label="Three cue illustrations and two rhythmic tempos">
        <rect x="10" y="10" width="76" height="44" rx="8" fill="#12171d" stroke="rgba(243,239,231,0.16)" />
        <line x1="24" y1="36" x2="72" y2="36" stroke="#e2b478" strokeWidth="3" strokeLinecap="round" />
        <text x="20" y="24" fill="#f3efe7" fontSize="8" fontFamily="monospace">LASER LINE</text>

        <rect x="96" y="10" width="76" height="44" rx="8" fill="#12171d" stroke="rgba(243,239,231,0.16)" />
        <path d="M122 36 C126 28, 126 44, 130 36 M136 32 C142 24, 142 48, 148 36" stroke="#f3efe7" strokeWidth="2" strokeLinecap="round" />
        <text x="108" y="24" fill="#f3efe7" fontSize="8" fontFamily="monospace">SOUND BEAT</text>

        <rect x="182" y="10" width="88" height="44" rx="8" fill="#12171d" stroke="rgba(243,239,231,0.16)" />
        <path d="M206 36 L214 28 L222 42 L230 28 L238 36" stroke="#5eead4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <text x="192" y="24" fill="#f3efe7" fontSize="8" fontFamily="monospace">GRIP PULSE</text>

        <text x="12" y="76" fill="rgba(243,239,231,0.68)" fontSize="8" fontFamily="monospace">RHYTHM A (72 BPM)</text>
        {[120, 160, 200, 240].map((x) => (
          <circle key={x} cx={x} cy="73" r="3.5" fill="#5eead4" />
        ))}
        <text x="12" y="96" fill="rgba(243,239,231,0.68)" fontSize="8" fontFamily="monospace">RHYTHM B (96 BPM)</text>
        {[120, 148, 176, 204, 232, 260].map((x) => (
          <circle key={x} cx={x} cy="93" r="3.5" fill="#e2b478" />
        ))}
      </svg>
    );
  }

  if (id === 'sensor-fusion') {
    return (
      <svg viewBox="0 0 280 108" style={{ width: '100%', height: 108 }} fill="none" aria-label="Synchronized Wearable and Cane motion traces">
        <text x="8" y="20" fill="#5eead4" fontSize="8.5" fontFamily="monospace">WEARABLE</text>
        <path d="M72 34 C90 12, 108 46, 126 24 C144 6, 162 44, 180 24 C198 10, 224 42, 268 24" stroke="#5eead4" strokeWidth="2.2" />
        <text x="8" y="66" fill="#e2b478" fontSize="8.5" fontFamily="monospace">CANE</text>
        <path d="M72 78 C90 56, 108 90, 126 68 C144 50, 162 88, 180 68 C198 54, 224 86, 268 68" stroke="#e2b478" strokeWidth="2.2" />
        {[126, 180, 224].map((x) => (
          <line key={x} x1={x} y1="14" x2={x} y2="92" stroke="#f3efe7" strokeWidth="1" strokeDasharray="3 3" opacity="0.38" />
        ))}
        <text x="72" y="102" fill="rgba(243,239,231,0.62)" fontSize="7.5" fontFamily="monospace">TIME-ALIGNED PACKETS</text>
      </svg>
    );
  }

  if (id === 'fall-alerts') {
    return (
      <svg viewBox="0 0 280 108" style={{ width: '100%', height: 108 }} fill="none" aria-label="Fall alert sequence from detection to caregiver notification">
        {[
          { x: 10, t: '1. IMPACT', s: 'IMU spike', c: '#f3efe7' },
          { x: 100, t: '2. CHECK', s: 'Cancel tone', c: '#e2b478' },
          { x: 190, t: '3. NOTIFY', s: 'Caregiver', c: '#5eead4' },
        ].map((box, i) => (
          <g key={box.t}>
            <rect x={box.x} y="24" width="80" height="58" rx="8" fill="#12171d" stroke={box.c} strokeWidth="1.5" />
            <text x={box.x + 8} y="44" fill={box.c} fontSize="8" fontFamily="monospace" fontWeight="bold">
              {box.t}
            </text>
            <text x={box.x + 8} y="62" fill="rgba(243,239,231,0.72)" fontSize="8" fontFamily="sans-serif">
              {box.s}
            </text>
            {i < 2 && (
              <path d={`M${box.x + 82} 53 H${box.x + 98}`} stroke="rgba(243,239,231,0.65)" strokeWidth="1.8" />
            )}
          </g>
        ))}
      </svg>
    );
  }

  if (id === 'gait-analytics') {
    return (
      <svg viewBox="0 0 280 108" style={{ width: '100%', height: 108 }} fill="none" aria-label="Sample data session summary and trend chart">
        <rect x="8" y="8" width="112" height="90" rx="8" fill="#12171d" stroke="rgba(243,239,231,0.16)" />
        <text x="16" y="24" fill="rgba(243,239,231,0.58)" fontSize="7.5" fontFamily="monospace">SAMPLE DATA</text>
        <text x="16" y="44" fill="#f3efe7" fontSize="12" fontWeight="bold">18 min walk</text>
        <text x="16" y="62" fill="rgba(243,239,231,0.8)" fontSize="9">Cadence: 94 spm</text>
        <text x="16" y="78" fill="#e2b478" fontSize="9">Pauses: 2 brief</text>

        <rect x="130" y="8" width="142" height="90" rx="8" fill="#12171d" stroke="rgba(243,239,231,0.16)" />
        <text x="140" y="24" fill="rgba(243,239,231,0.58)" fontSize="7.5" fontFamily="monospace">TREND (SAMPLE DATA)</text>
        <polyline points="142,74 170,64 198,68 226,52 256,44" stroke="#5eead4" strokeWidth="2.4" fill="none" />
        {[142, 170, 198, 226, 256].map((x, idx) => (
          <circle key={x} cx={x} cy={[74, 64, 68, 52, 44][idx]} r="3" fill="#e2b478" />
        ))}
      </svg>
    );
  }

  if (id === 'predictive-freezing') {
    return (
      <svg viewBox="0 0 280 108" style={{ width: '100%', height: 108 }} fill="none" aria-label="Illustrative timeline showing Walking to Possible freeze flagged to Cue offered">
        <line x1="24" y1="48" x2="256" y2="48" stroke="rgba(243,239,231,0.45)" strokeWidth="2" />
        {[
          { x: 36, l: 'Walking', c: '#5eead4', sub: 'Steady stride' },
          { x: 140, l: 'Possible freeze flagged', c: '#e2b478', sub: 'Signal shift' },
          { x: 242, l: 'Cue offered', c: '#f07b4b', sub: 'Earlier step cue' },
        ].map((pt) => (
          <g key={pt.l}>
            <circle cx={pt.x} cy="48" r="7" fill={pt.c} />
            <text x={pt.x} y="74" textAnchor="middle" fill="#f3efe7" fontSize="8" fontWeight="bold">
              {pt.l}
            </text>
            <text x={pt.x} y="88" textAnchor="middle" fill="rgba(243,239,231,0.6)" fontSize="7.5">
              {pt.sub}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 280 108" style={{ width: '100%', height: 108 }} fill="none" aria-label="Doorway cue versus obstacle alert">
      <rect x="8" y="10" width="126" height="88" rx="8" fill="#12171d" stroke="rgba(243,239,231,0.16)" />
      <text x="18" y="25" fill="#5eead4" fontSize="8" fontFamily="monospace">DOORWAY → CUE</text>
      <path d="M28 42 H54 M88 42 H114" stroke="#f3efe7" strokeWidth="3.2" strokeLinecap="round" />
      <line x1="52" y1="62" x2="90" y2="62" stroke="#e2b478" strokeWidth="2.8" />
      <text x="20" y="84" fill="rgba(243,239,231,0.68)" fontSize="8">Offer stepping line</text>

      <rect x="146" y="10" width="126" height="88" rx="8" fill="#12171d" stroke="rgba(243,239,231,0.16)" />
      <text x="156" y="25" fill="#e2b478" fontSize="8" fontFamily="monospace">OBSTACLE → ALERT</text>
      <rect x="188" y="40" width="42" height="18" rx="3" fill="rgba(226,180,120,0.22)" stroke="#e2b478" strokeWidth="1.8" />
      <text x="158" y="84" fill="rgba(243,239,231,0.68)" fontSize="8">Send tactile caution</text>
    </svg>
  );
};
