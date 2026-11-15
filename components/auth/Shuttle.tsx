/**
 * Hand-drawn space-shuttle stack (orbiter + orange external tank + two white
 * boosters), nose up. Purely decorative. Flames are added separately in CSS.
 */
export function Shuttle({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 276" role="presentation" focusable="false" aria-hidden="true">
      <defs>
        <linearGradient id="sh-white" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c7d0de" />
          <stop offset=".42" stopColor="#ffffff" />
          <stop offset="1" stopColor="#b9c4d6" />
        </linearGradient>
        <linearGradient id="sh-booster" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#aab5c8" />
          <stop offset=".4" stopColor="#f6f9fd" />
          <stop offset="1" stopColor="#9da9bd" />
        </linearGradient>
        <linearGradient id="sh-tank" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b9581d" />
          <stop offset=".45" stopColor="#f09a47" />
          <stop offset="1" stopColor="#a84a15" />
        </linearGradient>
      </defs>

      {/* external tank (behind) */}
      <path d="M100 5 C113 19 130 40 130 62 V240 H70 V62 C70 40 87 19 100 5 Z" fill="url(#sh-tank)" />
      <path d="M80 70 V236 M120 70 V236" stroke="#8d3d10" strokeOpacity=".4" strokeWidth="1" />

      {/* solid rocket boosters */}
      {[46, 154].map((cx) => (
        <g key={cx}>
          <path d={`M${cx} 30 C${cx + 8} 42 ${cx + 16} 52 ${cx + 16} 68 V238 H${cx - 16} V68 C${cx - 16} 52 ${cx - 8} 42 ${cx} 30 Z`} fill="url(#sh-booster)" stroke="#6d788c" strokeWidth="1" />
          <rect x={cx - 16} y="104" width="32" height="3.2" fill="#1b2433" />
          <rect x={cx - 16} y="170" width="32" height="3.2" fill="#1b2433" />
          <rect x={cx - 3} y="58" width="6" height="6" rx="1" fill="#e0a24a" />
          <path d={`M${cx - 12} 238 L${cx - 8} 252 H${cx + 8} L${cx + 12} 238 Z`} fill="#3b4354" />
        </g>
      ))}

      {/* orbiter */}
      <path
        d="M100 16 C108 24 114 44 115 70 L117 114 L168 202 L172 244 L118 244 L118 256 L82 256 L82 244 L28 244 L32 202 L83 114 L85 70 C86 44 92 24 100 16 Z"
        fill="url(#sh-white)"
        stroke="#99a4b8"
        strokeWidth="1"
      />
      <path d="M83 114 L32 202 L28 244 M117 114 L168 202 L172 244" fill="none" stroke="#161b27" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M36 232 H88 M112 232 H164" stroke="#8b97ad" strokeWidth="1.2" />
      <path d="M100 66 V240" stroke="#9aa6bb" strokeWidth="1" strokeOpacity=".7" />
      <path d="M100 16 C104 20 106 26 107 32 H93 C94 26 96 20 100 16 Z" fill="#1b2433" />
      <rect x="92" y="52" width="16" height="6" rx="2" fill="#1b2433" />
      <path d="M95 64 H105 M94 72 H106" stroke="#7d899f" strokeWidth="1" />

      {/* main engines */}
      <ellipse cx="91" cy="258" rx="6.5" ry="4" fill="#2a3040" />
      <ellipse cx="109" cy="258" rx="6.5" ry="4" fill="#2a3040" />
      <ellipse cx="100" cy="252" rx="6.5" ry="4" fill="#2a3040" />
    </svg>
  );
}
