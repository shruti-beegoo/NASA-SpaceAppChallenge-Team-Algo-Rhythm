"use client";

import { useEffect, useState } from "react";
import type { TardyState } from "@/hooks/useTardyState";

export default function TardyModel({ tardyState, color }: { tardyState: TardyState; color: string }) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setPhase((value) => (value + 1) % 360), 40);
    return () => window.clearInterval(id);
  }, []);
  const jitter = tardyState === "STRESS_ALERT" ? Math.sin(phase * 2) * 2 : 0;
  const sink = tardyState === "ATROPHY" ? 22 : 0;
  return (
    <svg className={`tardy-model tardy-${tardyState.toLowerCase()}`} viewBox="0 0 260 180" role="img" aria-label="Holographic digital tardigrade companion" style={{ color, transform: `translate(${jitter}px, ${sink}px)` }}>
      <g fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke">
        <ellipse cx="130" cy="82" rx="75" ry="32" />
        <ellipse cx="130" cy="82" rx="61" ry="24" opacity=".55" />
        {[78, 102, 126, 150, 174].map((x) => <ellipse key={x} cx={x} cy="82" rx="15" ry="29" opacity=".8" />)}
        <circle cx="197" cy="78" r="13" /><circle cx="201" cy="75" r="3" fill="currentColor" />
        {[76, 101, 151, 176].map((x) => <path key={x} d={`M${x} 105 Q ${x - 13} 130 ${x - 24} 142 M${x} 105 Q ${x + 13} 130 ${x + 24} 142`} />)}
        <path d="M214 67 Q236 51 239 35 M214 86 Q238 96 241 116" opacity=".8" />
      </g>
      <text x="130" y="168" textAnchor="middle" fill="currentColor" fontSize="10" letterSpacing="3" opacity=".8">TARDY // {tardyState}</text>
    </svg>
  );
}
