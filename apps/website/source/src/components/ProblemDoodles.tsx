import React from 'react';

interface DoodleProps {
  id: 'freezing' | 'doorways' | 'falls' | 'changes';
  compact?: boolean;
}

export const ProblemDoodle: React.FC<DoodleProps> = ({ id, compact = false }) => {
  const height = compact ? 115 : 155;

  if (id === 'freezing') {
    return (
      <svg
        viewBox="0 0 260 130"
        style={{ width: '100%', height }}
        fill="none"
        aria-label="Charcoal doodle of footprints stopping mid-stride with a faint outlined next step"
      >
        <ellipse cx="44" cy="78" rx="14" ry="8" transform="rotate(-8 44 78)" stroke="#11161c" strokeWidth="2.4" fill="rgba(17,22,28,0.12)" />
        <ellipse cx="92" cy="54" rx="14" ry="8" transform="rotate(-4 92 54)" stroke="#11161c" strokeWidth="2.4" fill="rgba(17,22,28,0.12)" />
        <ellipse cx="140" cy="76" rx="14" ry="8" transform="rotate(2 140 76)" stroke="#11161c" strokeWidth="2.4" fill="rgba(17,22,28,0.16)" />
        <line x1="170" y1="30" x2="170" y2="104" stroke="#b45309" strokeWidth="2.2" strokeDasharray="4 4" />
        <ellipse
          cx="206"
          cy="54"
          rx="14"
          ry="8"
          stroke="#11161c"
          strokeWidth="1.6"
          strokeDasharray="4 4"
          opacity="0.45"
        />
        <text x="152" y="22" fill="#0f766e" fontSize="9" fontFamily="monospace">
          pause
        </text>
      </svg>
    );
  }

  if (id === 'doorways') {
    return (
      <svg
        viewBox="0 0 260 130"
        style={{ width: '100%', height }}
        fill="none"
        aria-label="Two overhead sketches comparing a doorway threshold and a physical obstacle in the walking path"
      >
        <rect x="14" y="14" width="104" height="102" rx="8" stroke="#11161c" strokeWidth="1.6" strokeDasharray="3 3" opacity="0.5" />
        <path d="M22 44 H48 M84 44 H110" stroke="#11161c" strokeWidth="4" strokeLinecap="round" />
        <path d="M48 44 A 34 34 0 0 1 82 18" stroke="#11161c" strokeWidth="1.4" strokeDasharray="3 3" />
        <line x1="48" y1="62" x2="84" y2="62" stroke="#0f766e" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="66" cy="92" r="7" stroke="#11161c" strokeWidth="2" />
        <text x="38" y="110" fill="#0f766e" fontSize="9" fontFamily="monospace">
          DOORWAY
        </text>

        <rect x="142" y="14" width="104" height="102" rx="8" stroke="#11161c" strokeWidth="1.6" strokeDasharray="3 3" opacity="0.5" />
        <rect x="174" y="42" width="40" height="22" rx="3" stroke="#11161c" strokeWidth="2.4" fill="rgba(180,83,9,0.14)" />
        <path d="M194 90 C194 74, 166 72, 166 52" stroke="#b45309" strokeWidth="1.8" strokeDasharray="4 3" />
        <circle cx="194" cy="94" r="7" stroke="#11161c" strokeWidth="2" />
        <text x="166" y="110" fill="#b45309" fontSize="9" fontFamily="monospace">
          OBSTACLE
        </text>
      </svg>
    );
  }

  if (id === 'falls') {
    return (
      <svg
        viewBox="0 0 260 130"
        style={{ width: '100%', height }}
        fill="none"
        aria-label="Charcoal doodle of a seated figure beside a cane and a caregiver phone notification"
      >
        <path d="M18 106 Q 80 104, 148 106" stroke="#11161c" strokeWidth="2" strokeLinecap="round" />
        <circle cx="58" cy="54" r="9" stroke="#11161c" strokeWidth="2.3" />
        <path d="M56 64 L52 88 L78 96 L94 104" stroke="#11161c" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M55 72 L40 94" stroke="#11161c" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M98 104 L124 66 C128 60, 136 62, 134 69" stroke="#11161c" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M144 50 Q 160 36, 178 44" stroke="#b45309" strokeWidth="1.8" strokeDasharray="3 3" />
        <rect x="184" y="24" width="54" height="86" rx="9" stroke="#11161c" strokeWidth="2.2" fill="#ffffff" />
        <rect x="190" y="38" width="42" height="24" rx="4" fill="rgba(180,83,9,0.14)" stroke="#b45309" strokeWidth="1.4" />
        <text x="195" y="53" fill="#b45309" fontSize="8" fontFamily="monospace">
          ALERT
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 260 130"
      style={{ width: '100%', height }}
      fill="none"
      aria-label="Two rows of footprints spaced differently paired with a timeline"
    >
      <text x="14" y="30" fill="#11161c" fontSize="8.5" fontFamily="monospace" opacity="0.65">
        WEEK 1
      </text>
      {[64, 108, 152, 196, 236].map((cx, i) => (
        <ellipse
          key={cx}
          cx={cx}
          cy={i % 2 === 0 ? 24 : 33}
          rx="11"
          ry="5.5"
          stroke="#0f766e"
          strokeWidth="2"
          fill="rgba(15,118,110,0.12)"
        />
      ))}

      <text x="14" y="72" fill="#11161c" fontSize="8.5" fontFamily="monospace" opacity="0.65">
        WEEK 4
      </text>
      {[64, 88, 110, 174, 198].map((cx, i) => (
        <ellipse
          key={cx}
          cx={cx}
          cy={i % 2 === 0 ? 64 : 73}
          rx="10"
          ry="5"
          stroke="#11161c"
          strokeWidth="2"
          fill="rgba(17,22,28,0.14)"
        />
      ))}
      <line x1="138" y1="54" x2="138" y2="82" stroke="#b45309" strokeWidth="2" strokeDasharray="3 3" />

      <line x1="20" y1="106" x2="242" y2="106" stroke="#11161c" strokeWidth="1.8" />
      {[42, 104, 166, 224].map((x, idx) => (
        <circle
          key={x}
          cx={x}
          cy="106"
          r="4"
          fill={idx === 2 ? '#b45309' : '#0f766e'}
        />
      ))}
    </svg>
  );
};
