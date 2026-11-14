"use client";

import { useEffect, useRef, useState } from "react";
import { Radio, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { playTuningStatic } from "@/lib/innerstellar-audio";
import { recordCare } from "@/lib/companion";

interface Transmission { from: string; where: string; freq: string; lines: string[] }

// Fictional crew members. Written as grounding prompts and kind reminders.
const TRANSMISSIONS: Transmission[] = [
  { from: "Cmdr. Ilse Varga", where: "Kepler Relay Station", freq: "143.7", lines: ["Hey. If you're hearing this, you found a quiet corner. Good.", "Put both feet against something solid — a foothold, the wall, the floor.", "Press gently. Notice that it presses back. You're held here.", "Stay with that for three slow breaths. I'll wait."] },
  { from: "Dr. Tomás Ngata", where: "Europa Survey Lander", freq: "211.4", lines: ["Long shift on my end too.", "Try this: name five things you can see. Then four you can touch.", "Three sounds. Two smells. One thing you can taste.", "Funny how the room gets more real when you count it. Talk soon."] },
  { from: "Specialist Ada Reyes", where: "Lunar Gateway, Hab 2", freq: "98.2", lines: ["Reminder from someone who's been there: tired isn't failing.", "You are doing a very hard job in a very strange place.", "Drink some water. Eat something. Then decide what's next.", "The stars will still be out after a break. Promise."] },
  { from: "Engineer Bao Lin", where: "Mars Transit Vehicle Odyssey", freq: "176.9", lines: ["Day 211 here. Some days I miss rain so much it's silly.", "When it gets heavy I put my hand on my chest and breathe into it.", "In for four. Out for six. Like letting air out of a balloon.", "Missing home just means home is worth missing."] },
  { from: "Pilot Sana Okafor", where: "Ceres Outpost Lumen", freq: "305.1", lines: ["Quick one, between tasks.", "Unclench your jaw. Drop your shoulders. Soften your hands.", "Notice whatever's still tight — no need to fix it, just notice.", "That's it. That's the whole exercise. Proud of you."] },
  { from: "Medic Jonas Halvorsen", where: "Deep Space Habitat Aurora", freq: "127.5", lines: ["From one crew to another: it's okay to ask for help.", "Talking to your crew medical officer isn't a weakness — it's maintenance.", "We service the airlocks. We service ourselves too.", "Reach out today if today feels heavy."] },
  { from: "Geologist Mira Patel", where: "Titan Orbital Lab", freq: "254.0", lines: ["I keep a list of tiny good things. Today: warm coffee pouch, a funny email.", "What are three tiny good things from your day?", "They don't have to be big. Small is still real.", "Hold onto them for a moment before you go."] },
  { from: "Commander Lior Ben-Ami", where: "Phobos Survey Camp", freq: "189.3", lines: ["You don't have to feel okay to be okay.", "Feelings come in waves — like orbits, they pass and come around.", "Let this one pass through. You don't have to hold it.", "Signal fading. Be gentle with yourself."] },
];

type Phase = "idle" | "searching" | "receiving" | "done";

export function ListenSignal() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [index, setIndex] = useState(() => Math.floor(Math.random() * TRANSMISSIONS.length));
  const [shownLines, setShownLines] = useState<string[]>([]);
  const [typing, setTyping] = useState("");
  const [sound, setSound] = useState(true);
  const [voice, setVoice] = useState(false);
  const timers = useRef<number[]>([]);
  const recorded = useRef(false);
  const transmission = TRANSMISSIONS[index];

  const clearTimers = () => { timers.current.forEach((id) => window.clearTimeout(id)); timers.current = []; };
  useEffect(() => () => { clearTimers(); window.speechSynthesis?.cancel(); }, []);

  function speak(text: string) {
    if (!voice || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.88;
    utterance.pitch = 0.95;
    utterance.volume = 0.9;
    window.speechSynthesis.speak(utterance);
  }

  function tuneIn(nextIndex = index) {
    clearTimers();
    window.speechSynthesis?.cancel();
    setShownLines([]);
    setTyping("");
    setPhase("searching");
    if (sound) playTuningStatic(1.8);
    const msg = TRANSMISSIONS[nextIndex];
    let delay = 1900;
    timers.current.push(window.setTimeout(() => setPhase("receiving"), delay));
    msg.lines.forEach((line, lineIndex) => {
      for (let c = 1; c <= line.length; c += 1) {
        timers.current.push(window.setTimeout(() => setTyping(line.slice(0, c)), delay + c * 34));
      }
      delay += line.length * 34 + 200;
      timers.current.push(window.setTimeout(() => { setShownLines((current) => [...current, line]); setTyping(""); speak(line); }, delay));
      delay += 1500;
      if (lineIndex === msg.lines.length - 1) {
        timers.current.push(window.setTimeout(() => {
          setPhase("done");
          if (!recorded.current) { recorded.current = true; recordCare("innerstellar:signal"); }
        }, delay));
      }
    });
  }

  function another() {
    const next = (index + 1 + Math.floor(Math.random() * (TRANSMISSIONS.length - 1))) % TRANSMISSIONS.length;
    setIndex(next);
    tuneIn(next);
  }

  return (
    <div className="exp exp-signal">
      <div className={`signal-console phase-${phase}`}>
        <div className="signal-dial" aria-hidden="true">
          <div className="signal-scale">{Array.from({ length: 41 }, (_, i) => <i key={i} className={i % 5 === 0 ? "major" : ""} />)}</div>
          <span className="signal-needle" style={{ left: phase === "idle" ? "12%" : `${20 + (Number(transmission.freq) % 60)}%` }} />
        </div>
        <div className="signal-readout">
          <span><Radio size={14} /> {phase === "idle" ? "STANDING BY" : phase === "searching" ? "SCANNING…" : `${transmission.freq} MHz · LOCKED`}</span>
          <div className="signal-bars" aria-hidden="true">{Array.from({ length: 5 }, (_, i) => <i key={i} />)}</div>
        </div>

        <div className="signal-screen" aria-live="polite">
          {phase === "idle" && <p className="signal-idle">Somewhere out there, another crew member left a message for whoever needed it.</p>}
          {phase === "searching" && <p className="signal-idle signal-searching">Searching for a friendly frequency<span>.</span><span>.</span><span>.</span></p>}
          {(phase === "receiving" || phase === "done") && (
            <>
              <p className="signal-from"><b>{transmission.from}</b> · {transmission.where}</p>
              {shownLines.map((line) => <p key={line} className="signal-line">{line}</p>)}
              {typing && <p className="signal-line typing">{typing}<span className="companion-caret" /></p>}
              {phase === "done" && <p className="signal-end">— end of transmission —</p>}
            </>
          )}
        </div>
      </div>

      <div className="signal-actions">
        {phase === "idle" && <button type="button" className="exp-primary" onClick={() => tuneIn()}><Radio size={17} /> Listen for a signal</button>}
        {phase === "done" && <button type="button" className="exp-primary" onClick={another}><RotateCcw size={16} /> Find another signal</button>}
        <button type="button" className="exp-toggle" aria-pressed={sound} onClick={() => setSound((value) => !value)}>{sound ? <Volume2 size={15} /> : <VolumeX size={15} />} Static {sound ? "on" : "off"}</button>
        <button type="button" className="exp-toggle" aria-pressed={voice} onClick={() => { setVoice((value) => !value); window.speechSynthesis?.cancel(); }}>{voice ? <Volume2 size={15} /> : <VolumeX size={15} />} Read aloud {voice ? "on" : "off"}</button>
      </div>
      <p className="exp-note">These transmissions are fictional and pre-loaded on board — no network needed. Messages are written as gentle grounding prompts.</p>
    </div>
  );
}
