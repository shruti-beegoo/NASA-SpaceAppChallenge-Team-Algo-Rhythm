"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CirclePause,
  CirclePlay,
  HeartPulse,
  RotateCcw,
  Sparkles,
  Star,
  TimerReset,
} from "lucide-react";

type GamePhase = "setup" | "running" | "paused" | "complete";
type ObjectType = "ring" | "star" | "debris";
type BreathPhase = "Breathe in" | "Hold gently" | "Breathe out";
type Mood = "Calmer" | "Same" | "More tense";

interface GameObject {
  id: number;
  type: ObjectType;
  x: number;
  y: number;
  radius: number;
  speed: number;
  resolved: boolean;
  rotation: number;
}

interface WellnessLog {
  completedAt: string;
  durationSeconds: number;
  stars: number;
  rings: number;
  stability: number;
  mood: Mood;
}

const durations = [
  { seconds: 45, label: "Demo", detail: "45 sec" },
  { seconds: 120, label: "Reset", detail: "2 min" },
  { seconds: 180, label: "Extended", detail: "3 min" },
] as const;

const WELLNESS_LOG_KEY = "astrapulse:orbital-reset:v1";

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

function readLogs(): WellnessLog[] {
  try {
    const stored = localStorage.getItem(WELLNESS_LOG_KEY);
    return stored ? (JSON.parse(stored) as WellnessLog[]) : [];
  } catch {
    return [];
  }
}

export function OrbitalReset() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const astronautRef = useRef<HTMLImageElement | null>(null);
  const phaseRef = useRef<GamePhase>("setup");
  const durationRef = useRef(45);
  const elapsedRef = useRef(0);
  const lastFrameRef = useRef(0);
  const lastSecondRef = useRef(-1);
  const lastBreathRef = useRef<BreathPhase>("Breathe in");
  const nextIdRef = useRef(1);
  const ringSpawnRef = useRef(0);
  const starSpawnRef = useRef(0);
  const debrisSpawnRef = useRef(0);
  const objectsRef = useRef<GameObject[]>([]);
  const playerRef = useRef({ x: 0.2, y: 0.5 });
  const keysRef = useRef(new Set<string>());
  const touchRef = useRef({ x: 0, y: 0 });
  const hitCooldownRef = useRef(0);

  const [phase, setPhase] = useState<GamePhase>("setup");
  const [duration, setDuration] = useState(45);
  const [timeLeft, setTimeLeft] = useState(45);
  const [stars, setStars] = useState(0);
  const [rings, setRings] = useState(0);
  const [stability, setStability] = useState(100);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>("Breathe in");
  const [savedMood, setSavedMood] = useState<Mood | null>(null);

  useEffect(() => {
    const image = new Image();
    image.src = "/images/floating-astronaut.png";
    astronautRef.current = image;
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const finishSession = useCallback(() => {
    phaseRef.current = "complete";
    setPhase("complete");
    setTimeLeft(0);
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
  }, []);

  const drawFrame = useCallback((timestamp: number) => {
    const canvas = canvasRef.current;
    if (!canvas || phaseRef.current !== "running") return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const bounds = canvas.getBoundingClientRect();
    const width = Math.max(320, bounds.width);
    const height = Math.max(320, bounds.height);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.floor(width * pixelRatio) || canvas.height !== Math.floor(height * pixelRatio)) {
      canvas.width = Math.floor(width * pixelRatio);
      canvas.height = Math.floor(height * pixelRatio);
    }
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    const previous = lastFrameRef.current || timestamp;
    const delta = Math.min((timestamp - previous) / 1000, 0.034);
    lastFrameRef.current = timestamp;
    elapsedRef.current += delta;
    hitCooldownRef.current = Math.max(0, hitCooldownRef.current - delta);

    const remaining = Math.max(0, Math.ceil(durationRef.current - elapsedRef.current));
    if (remaining !== lastSecondRef.current) {
      lastSecondRef.current = remaining;
      setTimeLeft(remaining);
    }
    if (elapsedRef.current >= durationRef.current) {
      finishSession();
      return;
    }

    const breathPoint = elapsedRef.current % 12;
    const nextBreath: BreathPhase = breathPoint < 4 ? "Breathe in" : breathPoint < 6 ? "Hold gently" : "Breathe out";
    if (nextBreath !== lastBreathRef.current) {
      lastBreathRef.current = nextBreath;
      setBreathPhase(nextBreath);
    }

    const horizontal = (keysRef.current.has("arrowright") || keysRef.current.has("d") ? 1 : 0) - (keysRef.current.has("arrowleft") || keysRef.current.has("a") ? 1 : 0) + touchRef.current.x;
    const vertical = (keysRef.current.has("arrowdown") || keysRef.current.has("s") ? 1 : 0) - (keysRef.current.has("arrowup") || keysRef.current.has("w") ? 1 : 0) + touchRef.current.y;
    playerRef.current.x = Math.min(0.78, Math.max(0.08, playerRef.current.x + horizontal * delta * 0.32));
    playerRef.current.y = Math.min(0.86, Math.max(0.14, playerRef.current.y + vertical * delta * 0.44));

    ringSpawnRef.current -= delta;
    starSpawnRef.current -= delta;
    debrisSpawnRef.current -= delta;

    if (ringSpawnRef.current <= 0) {
      objectsRef.current.push({ id: nextIdRef.current++, type: "ring", x: width + 70, y: height * (0.2 + Math.random() * 0.6), radius: 42 + Math.random() * 14, speed: 94, resolved: false, rotation: 0 });
      ringSpawnRef.current = 4.2;
    }
    if (starSpawnRef.current <= 0) {
      objectsRef.current.push({ id: nextIdRef.current++, type: "star", x: width + 30, y: height * (0.13 + Math.random() * 0.74), radius: 9, speed: 76 + Math.random() * 24, resolved: false, rotation: 0 });
      starSpawnRef.current = 2.1;
    }
    if (debrisSpawnRef.current <= 0) {
      objectsRef.current.push({ id: nextIdRef.current++, type: "debris", x: width + 35, y: height * (0.16 + Math.random() * 0.68), radius: 15 + Math.random() * 7, speed: 82 + Math.random() * 26, resolved: false, rotation: Math.random() * Math.PI });
      debrisSpawnRef.current = 5.4;
    }

    const playerX = playerRef.current.x * width;
    const playerY = playerRef.current.y * height;
    const playerRadius = 22;

    for (const object of objectsRef.current) {
      const previousX = object.x;
      object.x -= object.speed * delta;
      object.rotation += delta;
      const distance = Math.hypot(object.x - playerX, object.y - playerY);

      if (!object.resolved && object.type === "star" && distance < playerRadius + object.radius + 5) {
        object.resolved = true;
        setStars((value) => value + 1);
      }
      if (!object.resolved && object.type === "debris" && distance < playerRadius + object.radius && hitCooldownRef.current === 0) {
        object.resolved = true;
        hitCooldownRef.current = 1.2;
        setStability((value) => Math.max(40, value - 8));
      }
      if (!object.resolved && object.type === "ring" && previousX >= playerX && object.x < playerX) {
        object.resolved = true;
        if (Math.abs(object.y - playerY) < object.radius * 0.7) {
          setRings((value) => value + 1);
          setStability((value) => Math.min(100, value + 3));
        }
      }
    }
    objectsRef.current = objectsRef.current.filter((object) => object.x > -90 && !((object.type === "star" || object.type === "debris") && object.resolved));

    const background = context.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, "#040a18");
    background.addColorStop(0.55, "#08152c");
    background.addColorStop(1, "#160b22");
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    for (let index = 0; index < 70; index += 1) {
      const starX = (index * 97 + elapsedRef.current * (5 + (index % 4))) % width;
      const starY = (index * 53) % height;
      const opacity = 0.25 + ((index * 17) % 50) / 100;
      context.fillStyle = `rgba(210,235,255,${opacity})`;
      context.fillRect(width - starX, starY, index % 9 === 0 ? 2 : 1, index % 9 === 0 ? 2 : 1);
    }

    const planetGlow = context.createRadialGradient(width * 0.86, height * 1.08, 0, width * 0.86, height * 1.08, height * 0.72);
    planetGlow.addColorStop(0, "rgba(255,112,54,.5)");
    planetGlow.addColorStop(0.36, "rgba(123,52,93,.18)");
    planetGlow.addColorStop(1, "rgba(5,10,24,0)");
    context.fillStyle = planetGlow;
    context.fillRect(0, 0, width, height);

    for (const object of objectsRef.current) {
      if (object.type === "ring") {
        context.save();
        context.shadowColor = "#76f7c4";
        context.shadowBlur = object.resolved ? 5 : 17;
        context.strokeStyle = object.resolved ? "rgba(118,247,196,.2)" : "rgba(118,247,196,.88)";
        context.lineWidth = 4;
        context.beginPath();
        context.arc(object.x, object.y, object.radius, 0, Math.PI * 2);
        context.stroke();
        context.strokeStyle = "rgba(129,213,255,.25)";
        context.lineWidth = 1;
        context.beginPath();
        context.arc(object.x, object.y, object.radius + 9, 0, Math.PI * 2);
        context.stroke();
        context.restore();
      } else if (object.type === "star") {
        context.save();
        context.translate(object.x, object.y);
        context.rotate(object.rotation);
        context.fillStyle = "#ffe28a";
        context.shadowColor = "#ffd45d";
        context.shadowBlur = 15;
        context.beginPath();
        for (let point = 0; point < 10; point += 1) {
          const radius = point % 2 === 0 ? 10 : 4.5;
          const angle = -Math.PI / 2 + point * Math.PI / 5;
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          if (point === 0) context.moveTo(x, y); else context.lineTo(x, y);
        }
        context.closePath();
        context.fill();
        context.restore();
      } else {
        context.save();
        context.translate(object.x, object.y);
        context.rotate(object.rotation);
        context.fillStyle = "#5f6878";
        context.strokeStyle = "#8994a5";
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(-object.radius, -4);
        context.lineTo(-5, -object.radius);
        context.lineTo(object.radius, -8);
        context.lineTo(object.radius * 0.7, object.radius);
        context.lineTo(-object.radius * 0.6, object.radius * 0.8);
        context.closePath();
        context.fill();
        context.stroke();
        context.restore();
      }
    }

    context.save();
    context.translate(playerX, playerY);
    const bob = Math.sin(elapsedRef.current * 3) * 3;
    context.shadowColor = hitCooldownRef.current > 0 ? "#ff7777" : "#6ee8ff";
    context.shadowBlur = hitCooldownRef.current > 0 ? 24 : 14;
    const image = astronautRef.current;
    if (image?.complete && image.naturalWidth > 0) {
      context.drawImage(image, -33, -43 + bob, 66, 86);
    } else {
      context.fillStyle = "#eaf7ff";
      context.beginPath();
      context.arc(0, bob, 20, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();

    frameRef.current = requestAnimationFrame(drawFrame);
  }, [finishSession]);

  function startSession() {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    durationRef.current = duration;
    elapsedRef.current = 0;
    lastFrameRef.current = 0;
    lastSecondRef.current = duration;
    ringSpawnRef.current = 0.8;
    starSpawnRef.current = 1.2;
    debrisSpawnRef.current = 3.2;
    objectsRef.current = [];
    playerRef.current = { x: 0.2, y: 0.5 };
    setTimeLeft(duration);
    setStars(0);
    setRings(0);
    setStability(100);
    setSavedMood(null);
    setBreathPhase("Breathe in");
    phaseRef.current = "running";
    setPhase("running");
    frameRef.current = requestAnimationFrame(drawFrame);
  }

  function togglePause() {
    if (phaseRef.current === "running") {
      phaseRef.current = "paused";
      setPhase("paused");
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    } else if (phaseRef.current === "paused") {
      phaseRef.current = "running";
      setPhase("running");
      lastFrameRef.current = performance.now();
      frameRef.current = requestAnimationFrame(drawFrame);
    }
  }

  function saveMood(mood: Mood) {
    const log: WellnessLog = { completedAt: new Date().toISOString(), durationSeconds: duration, stars, rings, stability, mood };
    const logs = readLogs();
    localStorage.setItem(WELLNESS_LOG_KEY, JSON.stringify([log, ...logs].slice(0, 30)));
    setSavedMood(mood);
  }

  function setTouchDirection(x: number, y: number) {
    touchRef.current = { x, y };
  }

  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) {
        event.preventDefault();
        keysRef.current.add(key);
      }
      if (key === "p" && (phaseRef.current === "running" || phaseRef.current === "paused")) togglePause();
    }
    function keyUp(event: KeyboardEvent) {
      keysRef.current.delete(event.key.toLowerCase());
    }
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
    };
  });

  return (
    <main className="orbital-reset-page">
      <header className="orbital-reset-header">
        <Link href="/dashboard"><ArrowLeft size={17} /> Health dashboard</Link>
        <div className="orbital-reset-brand"><span><HeartPulse size={18} /></span><b>ASTRA</b>PULSE</div>
        <span className="orbital-header-links"><Link href="/dashboard/innerstellar">Innerstellar</Link><Link href="/dashboard/companion">Companion</Link><span className="orbital-offline"><i /> OFFLINE READY</span></span>
      </header>

      <section className="orbital-reset-heading">
        <div><p>CREW WELLNESS · GUIDED ZERO-G BREAK</p><h1>Orbital Reset</h1><span>A calm, optional routine break—not a medical treatment or performance assessment.</span></div>
        <div className="orbital-session-stats" aria-live="polite">
          <span><TimerReset size={16} /><b>{formatTime(timeLeft)}</b><small>remaining</small></span>
          <span><Star size={16} /><b>{stars}</b><small>stars</small></span>
          <span><Sparkles size={16} /><b>{rings}</b><small>rings</small></span>
        </div>
      </section>

      <section className="orbital-game-shell">
        <div className="orbital-game-topbar">
          <div className="breath-indicator" data-phase={breathPhase}><i /><span><b>{breathPhase}</b><small>Follow the glow at your own comfortable pace</small></span></div>
          <div className="stability-meter"><span>Flight stability</span><div><i style={{ width: `${stability}%` }} /></div><b>{stability}%</b></div>
          {(phase === "running" || phase === "paused") && <button type="button" onClick={togglePause}>{phase === "paused" ? <CirclePlay size={18} /> : <CirclePause size={18} />}{phase === "paused" ? "Resume" : "Pause"}</button>}
        </div>

        <div className="orbital-canvas-wrap">
          <canvas ref={canvasRef} aria-label="Orbital Reset game area. Use arrow keys or WASD to guide the astronaut through glowing rings and stars." />

          {phase === "setup" && (
            <div className="orbital-game-overlay">
              <div className="orbital-overlay-card">
                <span className="orbital-overlay-icon"><Sparkles size={22} /></span>
                <p>OPTIONAL WELLNESS BREAK</p>
                <h2>Float, breathe, reset.</h2>
                <span>Guide the astronaut through breathing rings, collect stars, and gently avoid debris. There is no fail state.</span>
                <div className="duration-selector">
                  {durations.map((option) => <button type="button" key={option.seconds} className={duration === option.seconds ? "active" : ""} onClick={() => { setDuration(option.seconds); setTimeLeft(option.seconds); }}><b>{option.label}</b><small>{option.detail}</small></button>)}
                </div>
                <button className="orbital-start-button" type="button" onClick={startSession}><CirclePlay size={19} /> Start orbital reset</button>
                <small className="orbital-control-hint">Keyboard: arrows or WASD · Touch controls appear on mobile</small>
              </div>
            </div>
          )}

          {phase === "paused" && <div className="orbital-game-overlay"><div className="orbital-overlay-card compact"><CirclePause size={33} /><p>SESSION PAUSED</p><h2>Take your time.</h2><button className="orbital-start-button" type="button" onClick={togglePause}><CirclePlay size={19} /> Resume session</button></div></div>}

          {phase === "complete" && (
            <div className="orbital-game-overlay">
              <div className="orbital-overlay-card complete">
                <span className="orbital-overlay-icon"><Star size={22} /></span>
                <p>RESET COMPLETE</p>
                <h2>Welcome back, crew member.</h2>
                <div className="orbital-summary"><span><b>{formatTime(duration)}</b><small>session</small></span><span><b>{rings}</b><small>rings</small></span><span><b>{stars}</b><small>stars</small></span></div>
                <span>Optional check-in: how do you feel now?</span>
                <div className="mood-options">{(["Calmer", "Same", "More tense"] as Mood[]).map((mood) => <button type="button" key={mood} className={savedMood === mood ? "selected" : ""} onClick={() => saveMood(mood)}>{mood}</button>)}</div>
                {savedMood && <small className="mood-saved">Check-in saved locally on this device. Your companion will feel it too.</small>}
                <Link className="orbital-companion-link" href="/dashboard/companion"><Sparkles size={15} /> Visit your companion</Link>
                <button className="orbital-restart-button" type="button" onClick={startSession}><RotateCcw size={16} /> Play again</button>
              </div>
            </div>
          )}

          <div className="orbital-touch-controls" aria-label="Touch movement controls">
            <button type="button" aria-label="Move up" onPointerDown={() => setTouchDirection(0, -1)} onPointerUp={() => setTouchDirection(0, 0)} onPointerLeave={() => setTouchDirection(0, 0)} onPointerCancel={() => setTouchDirection(0, 0)}><ArrowUp size={20} /></button>
            <button type="button" aria-label="Move left" onPointerDown={() => setTouchDirection(-1, 0)} onPointerUp={() => setTouchDirection(0, 0)} onPointerLeave={() => setTouchDirection(0, 0)} onPointerCancel={() => setTouchDirection(0, 0)}><ChevronLeft size={22} /></button>
            <button type="button" aria-label="Move down" onPointerDown={() => setTouchDirection(0, 1)} onPointerUp={() => setTouchDirection(0, 0)} onPointerLeave={() => setTouchDirection(0, 0)} onPointerCancel={() => setTouchDirection(0, 0)}><ChevronDown size={22} /></button>
            <button type="button" aria-label="Move right" onPointerDown={() => setTouchDirection(1, 0)} onPointerUp={() => setTouchDirection(0, 0)} onPointerLeave={() => setTouchDirection(0, 0)} onPointerCancel={() => setTouchDirection(0, 0)}><ChevronRight size={22} /></button>
          </div>
        </div>
      </section>

      <footer className="orbital-reset-footer"><span>Movement and breathing prompts are optional. Stop if uncomfortable.</span><span>Session summaries remain in local browser storage.</span></footer>
    </main>
  );
}
