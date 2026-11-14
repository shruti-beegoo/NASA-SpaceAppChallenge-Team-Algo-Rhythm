"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Sprout, Wind } from "lucide-react";
import { recordCare } from "@/lib/companion";

type PlantKind = "bloom" | "fern" | "glow" | "crystal";
type Plant = { id: number; socket: number; kind: PlantKind; scale: number; hue: string };

const SOCKETS = [180, 248, 320, 392, 460];
const surfaceY = (x: number) => 252 + Math.pow((x - 320) / 175, 2) * 46;
const HUES = ["#ff8fa8", "#f6c667", "#aab4ff", "#ffb07a", "#8be9ff"];
const PROMPTS = [
  "Nothing to do here but watch.",
  "Notice your shoulders. Let them drop a little.",
  "Breathe slower than the garden grows.",
  "There's no right way to rest.",
  "Let your eyes go soft.",
];

/** Positioning lives on the outer group; the growth animation lives on the inner group so the two never fight. */
function Leaf({ at, delay, children }: { at: string; delay: string; children: ReactNode }) {
  return <g transform={at}><g className="plant-leaf" style={{ animationDelay: delay }}>{children}</g></g>;
}

function PlantArt({ plant }: { plant: Plant }) {
  const { kind, hue } = plant;
  if (kind === "fern") {
    return (
      <g>
        <path className="plant-stem" d="M0 0 C 4 -26 -8 -52 2 -78 C 8 -92 20 -94 18 -84" fill="none" stroke="#5fdc9a" strokeWidth={3} strokeLinecap="round" />
        {[[-14, 2], [-30, -1], [-46, 1], [-60, -1], [-72, 1]].map(([y, side], i) => (
          <Leaf key={i} at={`translate(${side > 0 ? 8 : -8} ${y}) rotate(${side > 0 ? -28 : 28})`} delay={`${7 + i * 3}s`}><ellipse rx={10 - i} ry={4} fill="#76f7c4" opacity={0.9} /></Leaf>
        ))}
        {[[-20, -1], [-38, 1], [-54, -1], [-66, 1]].map(([y, side], i) => (
          <Leaf key={`r${i}`} at={`translate(${side > 0 ? 8 : -8} ${y}) rotate(${side > 0 ? -28 : 28})`} delay={`${9 + i * 3}s`}><ellipse rx={9 - i} ry={3.6} fill="#5fdc9a" /></Leaf>
        ))}
      </g>
    );
  }
  if (kind === "glow") {
    return (
      <g>
        <path className="plant-stem" d="M0 0 C -10 -28 10 -46 0 -70" fill="none" stroke="#5fdc9a" strokeWidth={3} strokeLinecap="round" />
        <Leaf at="translate(-10 -25) rotate(25)" delay="8s"><ellipse rx={12} ry={5} fill="#76f7c4" /></Leaf>
        <Leaf at="translate(10 -44) rotate(-25)" delay="12s"><ellipse rx={11} ry={4.6} fill="#5fdc9a" /></Leaf>
        <g className="plant-bloom" style={{ animationDelay: "18s" }}>
          <circle cy={-82} r={16} fill="#76f7c4" opacity={0.22} className="plant-glow" />
          <path d="M0 -70 C -12 -74 -12 -92 0 -96 C 12 -92 12 -74 0 -70Z" fill="#c9fff0" stroke="#76f7c4" strokeWidth={1.5} />
          <circle cy={-84} r={4} fill="#ffffff" />
        </g>
      </g>
    );
  }
  if (kind === "crystal") {
    return (
      <g>
        <path className="plant-stem" d="M0 0 L0 -50" fill="none" stroke="#8f86f0" strokeWidth={3} strokeLinecap="round" />
        {[[-8, -18, -20, 0.9], [9, -26, 18, 0.8], [0, -48, 0, 1.1]].map(([x, y, r, s], i) => (
          <Leaf key={i} at={`translate(${x} ${y}) rotate(${r}) scale(${s})`} delay={`${8 + i * 6}s`}><path d="M0 0 L-7 -12 L0 -32 L7 -12Z" fill={i === 2 ? "#cfc9ff" : "#aab4ff"} stroke="#ffffff" strokeOpacity={0.5} strokeWidth={1} /></Leaf>
        ))}
        <g className="plant-bloom" style={{ animationDelay: "22s" }}>
          <circle cy={-84} r={3} fill="#fff" className="plant-glow" />
        </g>
      </g>
    );
  }
  return (
    <g>
      <path className="plant-stem" d="M0 0 C -8 -30 8 -56 0 -86" fill="none" stroke="#5fdc9a" strokeWidth={3.2} strokeLinecap="round" />
      <Leaf at="translate(-11 -29) rotate(28)" delay="7s"><ellipse rx={14} ry={6} fill="#76f7c4" /></Leaf>
      <Leaf at="translate(11 -52) rotate(-28)" delay="12s"><ellipse rx={13} ry={5.4} fill="#5fdc9a" /></Leaf>
      <g className="plant-bloom" style={{ animationDelay: "19s" }}>
        {[0, 72, 144, 216, 288].map((angle) => (
          <ellipse key={angle} cx={0} cy={-98} rx={6.5} ry={11} fill={hue} transform={`rotate(${angle} 0 -88)`} opacity={0.95} />
        ))}
        <circle cy={-88} r={5.5} fill="#fff3cf" />
      </g>
    </g>
  );
}

export function DriftingGarden() {
  const [plants, setPlants] = useState<Plant[]>([]);
  const [prompt, setPrompt] = useState(0);
  const [clearing, setClearing] = useState(false);
  const nextId = useRef(0);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const recorded = useRef(false);

  useEffect(() => {
    const id = window.setInterval(() => setPrompt((value) => (value + 1) % PROMPTS.length), 9000);
    return () => window.clearInterval(id);
  }, []);

  function plantAt(event: MouseEvent<SVGElement>) {
    const svg = svgRef.current;
    if (!svg || clearing) return;
    const box = svg.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 640;
    const kinds: PlantKind[] = ["bloom", "fern", "glow", "crystal"];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    const scale = 0.85 + Math.random() * 0.3;
    const hue = HUES[Math.floor(Math.random() * HUES.length)];
    setPlants((current) => {
      const used = new Set(current.map((plant) => plant.socket));
      const free = SOCKETS.map((socketX, index) => ({ index, distance: Math.abs(socketX - x) })).filter((item) => !used.has(item.index)).sort((a, b) => a.distance - b.distance);
      if (!free.length) return current;
      return [...current, { id: nextId.current++, socket: free[0].index, kind, scale, hue }];
    });
    if (!recorded.current) { recorded.current = true; recordCare("innerstellar:garden"); }
  }

  function letDrift() {
    setClearing(true);
    window.setTimeout(() => { setPlants([]); setClearing(false); }, 2200);
  }

  const full = plants.length >= SOCKETS.length;

  return (
    <div className="exp exp-garden">
      <div className="garden-stage">
        <p key={prompt} className="garden-prompt">{plants.length ? PROMPTS[prompt] : "Tap the asteroid to place a seed."}</p>
        <svg ref={svgRef} viewBox="0 0 640 440" className="garden-svg" role="img" aria-label={`Drifting asteroid garden with ${plants.length} plant${plants.length === 1 ? "" : "s"}`}>
          <defs>
            <radialGradient id="asteroid-fill" cx="42%" cy="30%" r="80%"><stop offset="0%" stopColor="#5d6680" /><stop offset="60%" stopColor="#363d54" /><stop offset="100%" stopColor="#1d2236" /></radialGradient>
            <radialGradient id="asteroid-moss" cx="50%" cy="0%" r="70%"><stop offset="0%" stopColor="#76f7c4" stopOpacity={0.4} /><stop offset="100%" stopColor="#76f7c4" stopOpacity={0} /></radialGradient>
          </defs>
          <g className="garden-comet"><circle cx={0} cy={0} r={2} fill="#fff" /><path d="M0 0 L-60 -18" stroke="url(#asteroid-moss)" strokeWidth={2} /></g>
          <g className={`garden-rock ${clearing ? "is-clearing" : ""}`}>
            <path d="M140 278 C150 236 220 228 320 236 C420 228 494 240 506 286 C520 336 470 384 400 396 C352 404 300 410 250 398 C182 386 128 334 140 278 Z" fill="url(#asteroid-fill)" stroke="#6e7898" strokeWidth={1.5} />
            <path d="M156 262 C210 238 430 236 492 266 C470 254 400 246 320 246 C240 246 180 252 156 262 Z" fill="url(#asteroid-moss)" />
            <ellipse cx={240} cy={330} rx={22} ry={11} fill="#262c42" opacity={0.75} />
            <ellipse cx={378} cy={352} rx={30} ry={13} fill="#262c42" opacity={0.7} />
            <ellipse cx={444} cy={308} rx={13} ry={7} fill="#262c42" opacity={0.7} />
            <ellipse cx={300} cy={372} rx={10} ry={5} fill="#262c42" opacity={0.6} />
            {SOCKETS.map((x, index) => !plants.some((plant) => plant.socket === index) && <circle key={x} className="garden-socket" cx={x} cy={surfaceY(x) + 2} r={5} />)}
            {plants.map((plant) => {
              const x = SOCKETS[plant.socket];
              return (
                <g key={plant.id} transform={`translate(${x} ${surfaceY(x)}) scale(${plant.scale * 1.45})`}>
                  <g className="plant-seed"><ellipse cx={0} cy={-3} rx={5} ry={3.5} fill="#c7a26a" /></g>
                  <g className="plant-sway" style={{ animationDelay: `${plant.id * 0.7}s` }}><PlantArt plant={plant} /></g>
                </g>
              );
            })}
            <path d="M140 220 L506 220 L506 300 L140 300 Z" fill="transparent" className="garden-hit" onClick={plantAt} />
          </g>
        </svg>
      </div>
      <div className="garden-footer">
        <span><Sprout size={15} /> {full ? "The asteroid is full and slowly blooming. Stay as long as you like." : "No timers, no streaks, no rewards. Plants grow at their own pace."}</span>
        {plants.length > 0 && <button type="button" onClick={letDrift} disabled={clearing}><Wind size={14} /> Let the garden drift away</button>}
      </div>
    </div>
  );
}
