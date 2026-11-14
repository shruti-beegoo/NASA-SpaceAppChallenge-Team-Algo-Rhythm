"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CirclePause, CirclePlay, Hand, RotateCcw, Sparkles, Wind } from "lucide-react";
import { recordCare } from "@/lib/companion";

type Point = [number, number];
const SKIES: { name: string; stars: Point[] }[] = [
  { name: "The Quiet Lantern", stars: [[150, 250], [220, 190], [300, 210], [360, 140], [440, 170], [500, 110], [470, 250], [380, 290]] },
  { name: "The Resting Heron", stars: [[130, 140], [200, 170], [270, 160], [330, 210], [410, 220], [480, 270], [440, 320], [350, 300]] },
  { name: "The Small Harbour", stars: [[160, 300], [190, 210], [260, 150], [340, 130], [420, 160], [480, 230], [500, 310], [330, 260]] },
  { name: "The Open Hand", stars: [[200, 320], [180, 230], [210, 140], [270, 110], [320, 150], [380, 120], [440, 170], [470, 260]] },
];
const PHASES = [
  { id: "in", label: "Breathe in", seconds: 4 },
  { id: "hold", label: "Hold gently", seconds: 2 },
  { id: "out", label: "Breathe out", seconds: 6 },
] as const;
const CYCLE = PHASES.reduce((sum, p) => sum + p.seconds, 0);

function seeded(seed: number) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

export function ConstellationBreath() {
  const [mode, setMode] = useState<"guided" | "free">("guided");
  const [skyIndex, setSkyIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [lines, setLines] = useState<[number, number][]>([]);
  const [lastStar, setLastStar] = useState<number | null>(null);
  const [complete, setComplete] = useState(false);
  const frame = useRef(0);
  const started = useRef(0);
  const offset = useRef(0);
  const recorded = useRef(false);
  const skipCarry = useRef(false);

  const sky = SKIES[skyIndex];
  const dust = useMemo(() => {
    const rand = seeded(skyIndex + 7);
    return Array.from({ length: 70 }, () => [rand() * 640, rand() * 400, rand() * 1.3 + 0.3, rand()] as const);
  }, [skyIndex]);

  // Guided breathing clock
  useEffect(() => {
    if (!running || mode !== "guided") return;
    started.current = performance.now();
    const tick = (now: number) => {
      setElapsed(offset.current + (now - started.current) / 1000);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame.current);
      if (skipCarry.current) skipCarry.current = false;
      else offset.current += (performance.now() - started.current) / 1000;
    };
  }, [running, mode]);

  const cycles = Math.floor(elapsed / CYCLE);
  const within = elapsed % CYCLE;
  const phase = within < 4 ? PHASES[0] : within < 6 ? PHASES[1] : PHASES[2];
  const phaseProgress = phase.id === "in" ? within / 4 : phase.id === "hold" ? (within - 4) / 2 : (within - 6) / 6;
  const guidedConnected = Math.min(sky.stars.length - 1, cycles);
  const breathScale = phase.id === "in" ? 0.55 + 0.45 * easeInOut(phaseProgress) : phase.id === "hold" ? 1 : 1 - 0.45 * easeInOut(phaseProgress);

  useEffect(() => {
    if (mode === "guided" && running && guidedConnected >= sky.stars.length - 1) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guidedConnected, mode, running]);

  function finish() {
    setRunning(false);
    setComplete(true);
    if (!recorded.current) { recorded.current = true; recordCare("innerstellar:constellation"); }
  }

  function reset(nextSky = skyIndex) {
    if (running && mode === "guided") skipCarry.current = true;
    cancelAnimationFrame(frame.current);
    offset.current = 0;
    setElapsed(0);
    setRunning(false);
    setLines([]);
    setLastStar(null);
    setComplete(false);
    setSkyIndex(nextSky);
  }

  function chooseMode(next: "guided" | "free") {
    reset();
    setMode(next);
  }

  function tapStar(index: number) {
    if (mode !== "free" || complete) return;
    if (lastStar === null) { setLastStar(index); return; }
    if (lastStar === index) return;
    const exists = lines.some(([a, b]) => (a === lastStar && b === index) || (a === index && b === lastStar));
    const next = exists ? lines : [...lines, [lastStar, index] as [number, number]];
    setLines(next);
    setLastStar(index);
    const touched = new Set(next.flat());
    if (touched.size === sky.stars.length && next.length >= sky.stars.length - 1) finish();
  }

  // Lines to draw
  const drawn: { a: Point; b: Point; key: string; partial?: boolean }[] = [];
  if (mode === "guided") {
    for (let i = 0; i < guidedConnected; i += 1) drawn.push({ a: sky.stars[i], b: sky.stars[i + 1], key: `g${i}` });
    if (running && phase.id === "out" && guidedConnected < sky.stars.length - 1) {
      const a = sky.stars[guidedConnected];
      const target = sky.stars[guidedConnected + 1];
      const p = easeInOut(phaseProgress);
      drawn.push({ a, b: [a[0] + (target[0] - a[0]) * p, a[1] + (target[1] - a[1]) * p], key: "partial", partial: true });
    }
  } else {
    lines.forEach(([a, b], i) => drawn.push({ a: sky.stars[a], b: sky.stars[b], key: `f${i}` }));
  }
  const litStars = new Set<number>(mode === "guided" ? Array.from({ length: guidedConnected + (running || complete ? 1 : 0) }, (_, i) => i) : lines.flat());
  if (mode === "free" && lastStar !== null) litStars.add(lastStar);
  const nextGuided = mode === "guided" && running ? guidedConnected + 1 : -1;

  return (
    <div className="exp exp-constellation">
      <div className="constellation-toolbar">
        <div className="companion-segment" role="radiogroup" aria-label="Breathing mode">
          <button type="button" role="radio" aria-checked={mode === "guided"} className={mode === "guided" ? "active" : ""} onClick={() => chooseMode("guided")}><Wind size={13} /> Guided breathing</button>
          <button type="button" role="radio" aria-checked={mode === "free"} className={mode === "free" ? "active" : ""} onClick={() => chooseMode("free")}><Hand size={13} /> Freeform</button>
        </div>
        <button type="button" className="exp-toggle" onClick={() => reset((skyIndex + 1) % SKIES.length)}><RotateCcw size={14} /> New sky</button>
      </div>

      <div className={`constellation-stage ${complete ? "is-complete" : ""}`}>
        <svg viewBox="0 0 640 400" className="constellation-svg" role="img" aria-label={complete ? `Constellation complete: ${sky.name}` : "Star field"}>
          <defs>
            <radialGradient id="star-glow"><stop offset="0%" stopColor="#fff" /><stop offset="40%" stopColor="#f6c667" stopOpacity={0.8} /><stop offset="100%" stopColor="#f6c667" stopOpacity={0} /></radialGradient>
          </defs>
          {dust.map(([x, y, r, d], i) => <circle key={i} cx={x} cy={y} r={r} fill="#cfe3ff" opacity={0.25 + d * 0.4} className="dust" style={{ animationDelay: `${d * 4}s` }} />)}
          {drawn.map((line) => <line key={line.key} x1={line.a[0]} y1={line.a[1]} x2={line.b[0]} y2={line.b[1]} className={`c-line ${line.partial ? "partial" : ""}`} />)}
          {sky.stars.map(([x, y], i) => (
            <g key={i} className={`c-star ${litStars.has(i) ? "lit" : ""} ${i === nextGuided ? "next" : ""} ${mode === "free" ? "tappable" : ""}`} onClick={() => tapStar(i)} transform={`translate(${x} ${y})`}>
              <circle r={22} fill="transparent" />
              <circle r={14} fill="url(#star-glow)" className="c-halo" />
              <circle r={3.6} fill="#fff" />
            </g>
          ))}
        </svg>

        {mode === "guided" && (
          <div className="breath-orb-wrap" aria-live="polite">
            <div className="breath-orb" style={{ transform: `scale(${running ? breathScale : 0.75})` }} data-phase={running ? phase.id : "idle"} />
            <b>{complete ? "Well breathed." : running ? phase.label : "Ready when you are"}</b>
            <small>{complete ? "" : running ? `Star ${Math.min(guidedConnected + 1, sky.stars.length - 1)} of ${sky.stars.length - 1}` : "In 4 · hold 2 · out 6"}</small>
          </div>
        )}
        {mode === "free" && !complete && <p className="constellation-hint">Tap stars in any order, at any pace. No breathing prompts — draw whatever shape feels right.</p>}

        {complete && (
          <div className="constellation-done">
            <Sparkles size={18} />
            <p>You drew <b>{mode === "guided" ? sky.name : "a constellation of your own"}</b>.</p>
            <button type="button" className="exp-toggle" onClick={() => reset((skyIndex + 1) % SKIES.length)}><RotateCcw size={14} /> Another sky</button>
          </div>
        )}
      </div>

      {mode === "guided" && !complete && (
        <button type="button" className="exp-primary" onClick={() => setRunning((value) => !value)}>
          {running ? <CirclePause size={18} /> : <CirclePlay size={18} />} {running ? "Pause" : elapsed > 0 ? "Continue breathing" : "Begin breathing"}
        </button>
      )}
      <p className="exp-note">Breathe at whatever pace is comfortable. If you feel light-headed, stop and breathe normally — or switch to freeform.</p>
    </div>
  );
}

function easeInOut(t: number) {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}
