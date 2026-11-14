"use client";

import { useRef, useState, type FormEvent } from "react";
import { EyeOff, Send } from "lucide-react";
import { recordCare } from "@/lib/companion";

const WORDS = ["worry", "deadline", "homesick", "tired", "noise", "doubt", "that conversation", "pressure", "restless", "too much"];

type Drift = { id: number; text: string; x: number; tilt: number; hue: number };

export function ThoughtOrbit() {
  const [text, setText] = useState("");
  const [drifts, setDrifts] = useState<Drift[]>([]);
  const [released, setReleased] = useState(0);
  const nextId = useRef(0);

  function release(value: string) {
    const clean = value.trim().slice(0, 48);
    if (!clean) return;
    const drift: Drift = { id: nextId.current++, text: clean, x: 12 + Math.random() * 76, tilt: (Math.random() - 0.5) * 30, hue: Math.random() };
    setDrifts((current) => [...current, drift]);
    setText(""); // the words leave the page immediately — nothing is kept
    setReleased((count) => count + 1);
    if (released === 0) recordCare("innerstellar:thought");
    window.setTimeout(() => setDrifts((current) => current.filter((item) => item.id !== drift.id)), 9500);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    release(text);
  }

  return (
    <div className="exp exp-thought">
      <div className="thought-sky" aria-live="polite">
        <div className="thought-horizon" aria-hidden="true" />
        {drifts.map((drift) => (
          <span key={drift.id} className="thought-drift" style={{ left: `${drift.x}%`, ["--tilt" as string]: `${drift.tilt}deg`, ["--star" as string]: drift.hue > 0.5 ? "#f6c667" : "#bfefff" }}>
            <span className="thought-words">{drift.text}</span>
            <span className="thought-star" aria-hidden="true" />
          </span>
        ))}
        {drifts.length === 0 && (
          <p className="thought-empty">{released > 0 ? "Gone. It's out there now, getting smaller." : "Whatever feels heavy — name it, then let it go."}</p>
        )}
      </div>

      <form className="thought-form" onSubmit={submit}>
        <input value={text} onChange={(event) => setText(event.target.value)} maxLength={48} placeholder="Type a word or a short thought…" aria-label="A thought to release" autoComplete="off" spellCheck={false} />
        <button type="submit" disabled={!text.trim()}><Send size={16} /> Release</button>
      </form>
      <div className="thought-chips" aria-label="Or choose a word">
        {WORDS.map((word) => <button key={word} type="button" onClick={() => release(word)}>{word}</button>)}
      </div>
      <p className="exp-privacy"><EyeOff size={14} /> Thoughts are <b>never saved, logged, or sent</b>. They exist only in this moment and disappear when the star fades.</p>
    </div>
  );
}
