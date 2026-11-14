"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { PetExpression, PetSpecies } from "@/lib/companion";

interface PetAvatarProps {
  species: PetSpecies;
  expression: PetExpression;
  /** 0–100; low health desaturates the pet and slows its float. */
  health?: number;
  /** 0–100; drives float speed. */
  energy?: number;
  /** Eyes follow the pointer anywhere on the page. */
  trackPointer?: boolean;
  /** Set to a changing number to trigger a happy "boop" squish. */
  boop?: number;
  size?: number | string;
  className?: string;
  label?: string;
}

type Look = { x: number; y: number };

const INK = "#262a3d";
const GLOW = "#76f7c4";

/* ------------------------------------------------------------------ */
/* Face — shared by every species                                      */
/* ------------------------------------------------------------------ */

function Eye({ x, y, expression, look, ink, r = 9.6 }: { x: number; y: number; expression: PetExpression; look: Look; ink: string; r?: number }) {
  const lx = look.x * 2.6;
  const ly = look.y * 2.2;
  if (expression === "joyful") {
    return <path d={`M${x - r} ${y + 2} Q${x} ${y - r - 2} ${x + r} ${y + 2}`} fill="none" stroke={ink} strokeWidth={3.4} strokeLinecap="round" />;
  }
  if (expression === "sleepy") {
    return <path d={`M${x - r} ${y} Q${x} ${y + r * 0.75} ${x + r} ${y}`} fill="none" stroke={ink} strokeWidth={3.2} strokeLinecap="round" />;
  }
  if (expression === "unwell") {
    const dir = x < 100 ? 1 : -1;
    return <path d={`M${x - r * 0.75 * dir} ${y - r * 0.7} L${x + r * 0.55 * dir} ${y} L${x - r * 0.75 * dir} ${y + r * 0.7}`} fill="none" stroke={ink} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />;
  }
  const big = expression === "sad" || expression === "lonely";
  const ry = big ? r * 1.18 : r * 1.12;
  const rx = big ? r * 1.02 : r * 0.92;
  const lookY = expression === "lonely" ? ly + 2.4 : ly;
  return (
    <g className="pet-eye">
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={ink} />
      <g transform={`translate(${lx} ${lookY})`}>
        <circle cx={x - rx * 0.32} cy={y - ry * 0.36} r={rx * (big ? 0.42 : 0.36)} fill="#fff" />
        <circle cx={x + rx * 0.34} cy={y + ry * 0.3} r={rx * 0.16} fill="#fff" opacity={0.9} />
      </g>
    </g>
  );
}

function Brows({ cx, cy, spread, expression, ink }: { cx: number; cy: number; spread: number; expression: PetExpression; ink: string }) {
  if (!(expression === "worried" || expression === "sad" || expression === "lonely")) return null;
  const y = cy - 15;
  return (
    <g stroke={ink} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0.85}>
      <path d={`M${cx - spread - 8} ${y + 2} Q${cx - spread} ${y - 1} ${cx - spread + 6} ${y - 5}`} />
      <path d={`M${cx + spread + 8} ${y + 2} Q${cx + spread} ${y - 1} ${cx + spread - 6} ${y - 5}`} />
    </g>
  );
}

function Mouth({ cx, cy, expression, ink, cat }: { cx: number; cy: number; expression: PetExpression; ink: string; cat?: boolean }) {
  switch (expression) {
    case "joyful":
      return (
        <g>
          <path d={`M${cx - 10} ${cy - 2} Q${cx} ${cy + 15} ${cx + 10} ${cy - 2} Z`} fill="#4a2333" stroke={ink} strokeWidth={2} strokeLinejoin="round" />
          <ellipse cx={cx} cy={cy + 6} rx={5} ry={3} fill="#ff8fa8" />
        </g>
      );
    case "content":
      return cat
        ? <path d={`M${cx - 9} ${cy} Q${cx - 4.5} ${cy + 6} ${cx} ${cy} Q${cx + 4.5} ${cy + 6} ${cx + 9} ${cy}`} fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round" />
        : <path d={`M${cx - 8} ${cy} Q${cx} ${cy + 9} ${cx + 8} ${cy}`} fill="none" stroke={ink} strokeWidth={2.8} strokeLinecap="round" />;
    case "calm":
      return <path d={`M${cx - 5} ${cy + 1} Q${cx} ${cy + 5} ${cx + 5} ${cy + 1}`} fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round" />;
    case "sleepy":
      return <ellipse cx={cx} cy={cy + 2} rx={3.4} ry={4} fill="#4a2333" stroke={ink} strokeWidth={1.6} />;
    case "worried":
    case "unwell":
      return <path d={`M${cx - 9} ${cy + 3} q3 -4 6 0 t6 0 t6 0`} fill="none" stroke={ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />;
    case "sad":
      return <path d={`M${cx - 8} ${cy + 6} Q${cx} ${cy - 3} ${cx + 8} ${cy + 6}`} fill="none" stroke={ink} strokeWidth={2.8} strokeLinecap="round" />;
    case "lonely":
      return <path d={`M${cx - 5} ${cy + 5} Q${cx} ${cy + 1} ${cx + 5} ${cy + 5}`} fill="none" stroke={ink} strokeWidth={2.6} strokeLinecap="round" />;
  }
}

function Face({ cx, cy, spread = 20, expression, look, ink = INK, cat, eyeR }: { cx: number; cy: number; spread?: number; expression: PetExpression; look: Look; ink?: string; cat?: boolean; eyeR?: number }) {
  const blush = expression === "joyful" ? 0.75 : expression === "unwell" ? 0.18 : 0.5;
  return (
    <g className="pet-face">
      <ellipse cx={cx - spread - 10} cy={cy + 12} rx={8} ry={5} fill="#ff8fa8" opacity={blush} />
      <ellipse cx={cx + spread + 10} cy={cy + 12} rx={8} ry={5} fill="#ff8fa8" opacity={blush} />
      <Brows cx={cx} cy={cy} spread={spread} expression={expression} ink={ink} />
      <g className="pet-eyes">
        <Eye x={cx - spread} y={cy} expression={expression} look={look} ink={ink} r={eyeR} />
        <Eye x={cx + spread} y={cy} expression={expression} look={look} ink={ink} r={eyeR} />
      </g>
      <Mouth cx={cx} cy={cy + 15} expression={expression} ink={ink} cat={cat} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Emotion extras                                                      */
/* ------------------------------------------------------------------ */

function Extras({ expression, faceX, faceY, spread }: { expression: PetExpression; faceX: number; faceY: number; spread: number }) {
  return (
    <g className="pet-extras" pointerEvents="none">
      {expression === "sad" && (
        <>
          <path className="pet-tear" d={`M${faceX - spread - 4} ${faceY + 9} q-4 7 0 10 q4 -3 0 -10z`} fill="#8be9ff" opacity={0.9} />
          <path className="pet-tear pet-tear-late" d={`M${faceX + spread + 4} ${faceY + 9} q-4 7 0 10 q4 -3 0 -10z`} fill="#8be9ff" opacity={0.9} />
        </>
      )}
      {expression === "worried" && (
        <path className="pet-sweat" d={`M${faceX + spread + 26} ${faceY - 28} q-6 10 0 14 q6 -4 0 -14z`} fill="#8be9ff" stroke="#fff" strokeWidth={1} opacity={0.95} />
      )}
      {expression === "sleepy" && (
        <g className="pet-zzz" fill="#cfe3ff" fontWeight={800} fontFamily="Inter, system-ui, sans-serif">
          <text x={faceX + spread + 26} y={faceY - 26} fontSize={16}>z</text>
          <text x={faceX + spread + 38} y={faceY - 42} fontSize={12}>z</text>
          <text x={faceX + spread + 48} y={faceY - 56} fontSize={9}>z</text>
        </g>
      )}
      {expression === "joyful" && (
        <g className="pet-sparkles" fill="#f6c667">
          {[[faceX - 70, faceY - 40, 1], [faceX + 68, faceY - 30, 0.8], [faceX + 58, faceY + 40, 0.6]].map(([x, y, s], i) => (
            <path key={i} d={`M${x} ${y - 9 * s} L${x + 2.4 * s} ${y - 2.4 * s} L${x + 9 * s} ${y} L${x + 2.4 * s} ${y + 2.4 * s} L${x} ${y + 9 * s} L${x - 2.4 * s} ${y + 2.4 * s} L${x - 9 * s} ${y} L${x - 2.4 * s} ${y - 2.4 * s}Z`} style={{ animationDelay: `${i * 0.45}s` }} />
          ))}
        </g>
      )}
      {expression === "lonely" && (
        <g className="pet-thought" fill="rgba(255,255,255,.75)">
          <circle cx={faceX + spread + 30} cy={faceY - 24} r={3} />
          <circle cx={faceX + spread + 40} cy={faceY - 36} r={4.5} />
          <g transform={`translate(${faceX + spread + 56} ${faceY - 56})`}>
            <circle r={13} />
            <circle r={7} fill="#4ea4ff" />
            <path d="M-3 -4 q4 1 3 5 q-3 1 -4 -2z M2 1 q3 0 2 3 q-2 1 -2 -3z" fill="#5fdc9a" />
          </g>
        </g>
      )}
    </g>
  );
}

function Bandage({ x, y, rotate = -18 }: { x: number; y: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <rect x={-15} y={-5.5} width={30} height={11} rx={5.5} fill="#ffe2bd" stroke="#e8b47c" strokeWidth={1.2} />
      <rect x={-5} y={-5.5} width={10} height={11} fill="#f5c993" />
      {[[-11, -1.5], [-11, 1.5], [9, -1.5], [9, 1.5]].map(([dx, dy], i) => <circle key={i} cx={dx} cy={dy} r={0.9} fill="#d79a5e" />)}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Species                                                             */
/* ------------------------------------------------------------------ */

function droopFor(expression: PetExpression) {
  return expression === "sad" || expression === "unwell" ? 1 : expression === "lonely" || expression === "sleepy" ? 0.7 : expression === "worried" ? 0.35 : 0;
}

function Mochi({ expression, look, uid }: { expression: PetExpression; look: Look; uid: string }) {
  const droop = droopFor(expression);
  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-mochi`} cx="40%" cy="30%" r="75%"><stop offset="0%" stopColor="#ffffff" /><stop offset="70%" stopColor="#e9f6ff" /><stop offset="100%" stopColor="#c9def2" /></radialGradient>
      </defs>
      <g className="pet-ear pet-ear-left" style={{ transform: `rotate(${-14 - droop * 118}deg)`, transformOrigin: "84px 86px" }}>
        <ellipse cx={84} cy={50} rx={15} ry={38} fill={`url(#${uid}-mochi)`} stroke="#bdd3e8" strokeWidth={1.5} />
        <ellipse cx={84} cy={54} rx={7} ry={26} fill="#ffc6d6" />
      </g>
      <g className="pet-ear pet-ear-right" style={{ transform: `rotate(${14 + droop * 118}deg)`, transformOrigin: "116px 86px" }}>
        <ellipse cx={116} cy={50} rx={15} ry={38} fill={`url(#${uid}-mochi)`} stroke="#bdd3e8" strokeWidth={1.5} />
        <ellipse cx={116} cy={54} rx={7} ry={26} fill="#ffc6d6" />
      </g>
      <ellipse cx={100} cy={128} rx={60} ry={52} fill={`url(#${uid}-mochi)`} stroke="#bdd3e8" strokeWidth={1.5} />
      <ellipse cx={76} cy={176} rx={15} ry={8} fill="#e2f0fb" stroke="#bdd3e8" strokeWidth={1.2} />
      <ellipse cx={124} cy={176} rx={15} ry={8} fill="#e2f0fb" stroke="#bdd3e8" strokeWidth={1.2} />
      <path d="M93 92 a9 9 0 1 0 12 -8 a7 7 0 1 1 -12 8z" fill="#f6c667" opacity={0.95} />
      <Face cx={100} cy={124} spread={23} expression={expression} look={look} />
      {expression === "unwell" && <Bandage x={128} y={96} />}
    </g>
  );
}

function Nova({ expression, look, uid }: { expression: PetExpression; look: Look; uid: string }) {
  const droop = droopFor(expression);
  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-nova`} cx="38%" cy="30%" r="78%"><stop offset="0%" stopColor="#ffd2ad" /><stop offset="65%" stopColor="#ffa56f" /><stop offset="100%" stopColor="#e9804c" /></radialGradient>
      </defs>
      <g className="pet-tail">
        <path d="M150 160 C190 150 188 104 166 96" fill="none" stroke={`url(#${uid}-nova)`} strokeWidth={13} strokeLinecap="round" />
        <path d="M166 82 l3.5 8 l8.5 .8 l-6.5 5.6 l2 8.4 l-7.5 -4.4 l-7.5 4.4 l2 -8.4 l-6.5 -5.6 l8.5 -.8z" fill="#f6c667" stroke="#fff3cf" strokeWidth={1} />
      </g>
      <g style={{ transform: `rotate(${-droop * 28}deg)`, transformOrigin: "62px 92px" }} className="pet-ear">
        <path d="M48 98 L56 44 Q60 38 66 44 L94 80 Z" fill={`url(#${uid}-nova)`} stroke="#d9743f" strokeWidth={1.5} strokeLinejoin="round" />
        <path d="M60 86 L62 56 L82 80 Z" fill="#ffc6d6" />
      </g>
      <g style={{ transform: `rotate(${droop * 28}deg)`, transformOrigin: "138px 92px" }} className="pet-ear">
        <path d="M152 98 L144 44 Q140 38 134 44 L106 80 Z" fill={`url(#${uid}-nova)`} stroke="#d9743f" strokeWidth={1.5} strokeLinejoin="round" />
        <path d="M140 86 L138 56 L118 80 Z" fill="#ffc6d6" />
      </g>
      <ellipse cx={100} cy={124} rx={62} ry={54} fill={`url(#${uid}-nova)`} stroke="#d9743f" strokeWidth={1.5} />
      <ellipse cx={100} cy={146} rx={34} ry={22} fill="#fff1e3" opacity={0.85} />
      <path d="M86 82 q14 -8 28 0" fill="none" stroke="#e17a43" strokeWidth={4} strokeLinecap="round" opacity={0.55} />
      <path d="M92 74 q8 -4 16 0" fill="none" stroke="#e17a43" strokeWidth={3.5} strokeLinecap="round" opacity={0.45} />
      <ellipse cx={74} cy={177} rx={14} ry={8} fill="#ffb98a" stroke="#d9743f" strokeWidth={1.2} />
      <ellipse cx={126} cy={177} rx={14} ry={8} fill="#ffb98a" stroke="#d9743f" strokeWidth={1.2} />
      <g stroke="#a7532b" strokeWidth={1.6} strokeLinecap="round" opacity={0.55}>
        <path d="M44 132 l-18 -3 M45 140 l-18 3 M156 132 l18 -3 M155 140 l18 3" />
      </g>
      <path d="M97 130 l3 3 l3 -3z" fill="#ff8fa8" />
      <Face cx={100} cy={118} spread={24} expression={expression} look={look} cat />
      {expression === "unwell" && <Bandage x={70} y={92} rotate={20} />}
    </g>
  );
}

function Blip({ expression, look, uid }: { expression: PetExpression; look: Look; uid: string }) {
  const droop = droopFor(expression);
  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-blip`} cx="40%" cy="28%" r="80%"><stop offset="0%" stopColor="#d6fff0" /><stop offset="55%" stopColor="#8ff5cf" /><stop offset="100%" stopColor="#3fc6a4" /></radialGradient>
        <radialGradient id={`${uid}-bulb`}><stop offset="0%" stopColor="#fff6d4" /><stop offset="100%" stopColor="#f6c667" /></radialGradient>
      </defs>
      <g className="pet-antenna" style={{ transform: `rotate(${droop * 35}deg)`, transformOrigin: "100px 76px" }}>
        <path d="M100 76 Q96 52 106 36" fill="none" stroke="#3fc6a4" strokeWidth={4} strokeLinecap="round" />
        <circle className="pet-bulb" cx={106} cy={32} r={9} fill={`url(#${uid}-bulb)`} />
      </g>
      <path d="M40 140 C36 96 64 72 100 72 C136 72 164 96 160 140 C158 166 150 180 136 178 C126 177 124 168 114 170 C106 172 104 180 96 180 C86 180 84 170 74 172 C62 174 58 182 50 176 C42 170 41 156 40 140 Z" fill={`url(#${uid}-blip)`} stroke="#35b292" strokeWidth={1.6} />
      <circle cx={136} cy={104} r={6} fill="#ffffff" opacity={0.35} />
      <circle cx={66} cy={150} r={5} fill="#ffffff" opacity={0.3} />
      <circle cx={146} cy={140} r={3.5} fill="#ffffff" opacity={0.3} />
      <path d="M44 132 q-14 4 -12 16" fill="none" stroke="#5fdcb8" strokeWidth={9} strokeLinecap="round" className="pet-arm-left" />
      <path d="M156 132 q14 4 12 16" fill="none" stroke="#5fdcb8" strokeWidth={9} strokeLinecap="round" className="pet-arm-right" />
      <Face cx={100} cy={120} spread={21} expression={expression} look={look} eyeR={10.5} />
      {expression === "unwell" && <Bandage x={128} y={88} />}
    </g>
  );
}

function Tardy({ expression, look, uid }: { expression: PetExpression; look: Look; uid: string }) {
  return (
    <g>
      <defs>
        <radialGradient id={`${uid}-tardy`} cx="40%" cy="28%" r="80%"><stop offset="0%" stopColor="#e6e3ff" /><stop offset="60%" stopColor="#b9b2ff" /><stop offset="100%" stopColor="#8a80ea" /></radialGradient>
      </defs>
      {[48, 78, 122, 152].map((x, i) => (
        <g key={x} className="pet-leg" style={{ animationDelay: `${i * 0.15}s`, transformOrigin: `${x}px 164px` }}>
          <rect x={x - 10} y={156} width={20} height={22} rx={10} fill="#a59df6" stroke="#7d73df" strokeWidth={1.4} />
          <path d={`M${x - 6} 176 l0 4 M${x} 177 l0 4 M${x + 6} 176 l0 4`} stroke="#fff" strokeWidth={2} strokeLinecap="round" />
        </g>
      ))}
      <ellipse cx={100} cy={122} rx={70} ry={50} fill={`url(#${uid}-tardy)`} stroke="#7d73df" strokeWidth={1.6} />
      {[62, 86, 114, 138].map((x) => <path key={x} d={`M${x} 78 Q${x - 8} 122 ${x} 168`} fill="none" stroke="#8f86f0" strokeWidth={1.6} opacity={0.4} />)}
      <ellipse cx={74} cy={92} rx={14} ry={7} fill="#fff" opacity={0.35} transform="rotate(-20 74 92)" />
      <circle cx={100} cy={146} r={7} fill="#d2ccff" stroke="#7d73df" strokeWidth={1.4} />
      <Face cx={100} cy={118} spread={25} expression={expression} look={look} />
      {expression === "unwell" && <Bandage x={134} y={92} />}
    </g>
  );
}

function Bolt({ expression, look, uid }: { expression: PetExpression; look: Look; uid: string }) {
  const droop = droopFor(expression);
  const sad = expression === "sad" || expression === "lonely" || expression === "unwell";
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-bolt`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f1f8ff" /><stop offset="100%" stopColor="#a8c1d8" /></linearGradient>
      </defs>
      <g className="pet-antenna" style={{ transform: `rotate(${droop * 40}deg)`, transformOrigin: "100px 58px" }}>
        <path d="M100 58 L100 36" stroke="#8ea8c0" strokeWidth={4} strokeLinecap="round" />
        <circle className="pet-bulb" cx={100} cy={31} r={7} fill={sad ? "#8ea8c0" : GLOW} />
      </g>
      <rect x={66} y={140} width={68} height={40} rx={16} fill={`url(#${uid}-bolt)`} stroke="#86a3bd" strokeWidth={1.6} />
      <path className="pet-core" d="M100 172 l-11 -11 a6.5 6.5 0 0 1 11 -7 a6.5 6.5 0 0 1 11 7z" fill="#ff704c" />
      <rect x={52} y={146} width={14} height={26} rx={7} fill="#c4d7e8" stroke="#86a3bd" strokeWidth={1.4} className="pet-arm-left" />
      <rect x={134} y={146} width={14} height={26} rx={7} fill="#c4d7e8" stroke="#86a3bd" strokeWidth={1.4} className="pet-arm-right" />
      <rect x={40} y={56} width={120} height={94} rx={30} fill={`url(#${uid}-bolt)`} stroke="#86a3bd" strokeWidth={1.8} />
      <rect x={52} y={68} width={96} height={70} rx={22} fill="#0b1a2b" />
      <rect x={52} y={68} width={96} height={70} rx={22} fill="none" stroke={GLOW} strokeOpacity={0.25} strokeWidth={2} />
      <circle cx={36} cy={103} r={7} fill="#c4d7e8" stroke="#86a3bd" strokeWidth={1.4} />
      <circle cx={164} cy={103} r={7} fill="#c4d7e8" stroke="#86a3bd" strokeWidth={1.4} />
      <g style={{ filter: `drop-shadow(0 0 3px ${GLOW})` }}>
        <Face cx={100} cy={96} spread={20} expression={expression} look={look} ink={GLOW} eyeR={8} />
      </g>
      {expression === "unwell" && <Bandage x={136} y={62} />}
    </g>
  );
}

const SPECIES = { mochi: Mochi, nova: Nova, blip: Blip, tardy: Tardy, bolt: Bolt } as const;
const FACE_ANCHOR: Record<PetSpecies, [number, number, number]> = {
  mochi: [100, 124, 23], nova: [100, 118, 24], blip: [100, 120, 21], tardy: [100, 118, 25], bolt: [100, 96, 20],
};

/* ------------------------------------------------------------------ */
/* Avatar                                                              */
/* ------------------------------------------------------------------ */

export function PetAvatar({ species, expression, health = 90, energy = 70, trackPointer = false, boop = 0, size = 220, className = "", label }: PetAvatarProps) {
  const uid = useId().replace(/:/g, "");
  const ref = useRef<SVGSVGElement | null>(null);
  const [look, setLook] = useState<Look>({ x: 0, y: 0 });
  const [booping, setBooping] = useState(false);

  useEffect(() => {
    if (!trackPointer) return;
    let frame = 0;
    function move(event: PointerEvent) {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = ref.current?.getBoundingClientRect();
        if (!box) return;
        const dx = event.clientX - (box.left + box.width / 2);
        const dy = event.clientY - (box.top + box.height / 2);
        const dist = Math.hypot(dx, dy) || 1;
        const pull = Math.min(1, dist / 260);
        setLook({ x: (dx / dist) * pull, y: (dy / dist) * pull });
      });
    }
    function reset() { setLook({ x: 0, y: 0 }); }
    window.addEventListener("pointermove", move);
    document.addEventListener("pointerleave", reset);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("pointermove", move); document.removeEventListener("pointerleave", reset); };
  }, [trackPointer]);

  useEffect(() => {
    if (!boop) return;
    setBooping(true);
    const id = window.setTimeout(() => setBooping(false), 650);
    return () => window.clearTimeout(id);
  }, [boop]);

  const Body = SPECIES[species];
  const [fx, fy, spread] = FACE_ANCHOR[species];
  const saturation = 0.35 + Math.min(100, Math.max(0, health)) / 100 * 0.65;
  const floatSeconds = 2.6 + (100 - Math.min(100, Math.max(0, energy))) / 100 * 3.2;
  const style = {
    width: size,
    height: size,
    filter: `saturate(${saturation.toFixed(2)})`,
    ["--pet-float" as string]: `${floatSeconds.toFixed(2)}s`,
  } as CSSProperties;

  return (
    <svg
      ref={ref}
      viewBox="0 0 200 200"
      className={`pet-avatar pet-${species} pet-mood-${expression} ${booping ? "pet-booping" : ""} ${className}`}
      style={style}
      role="img"
      aria-label={label ?? `${species} companion looking ${expression}`}
    >
      <ellipse className="pet-shadow" cx={100} cy={190} rx={52} ry={6} fill="rgba(0,0,0,.35)" />
      <g className="pet-body">
        <Body expression={expression} look={look} uid={uid} />
        <Extras expression={expression} faceX={fx} faceY={fy} spread={spread} />
      </g>
    </svg>
  );
}
