"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { PetAvatar } from "@/components/wellness/PetAvatar";
import { COMPANION_EVENT, PETS, loadCompanion, readCompanion, type CompanionReading, type CompanionState } from "@/lib/companion";
import "./wellness.css";

/** Small floating companion shown on the dashboard. It mirrors the full companion page. */
export function CompanionPeek() {
  const [state, setState] = useState<CompanionState | null>(null);
  const [reading, setReading] = useState<CompanionReading | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const sync = () => { const next = loadCompanion(); setState(next); setReading(readCompanion(next)); };
    sync();
    try {
      const saved = window.sessionStorage.getItem("astrapulse:companion-peek");
      // On phones the bubble starts tucked away so it never covers readings.
      setCollapsed(saved ? saved === "collapsed" : window.matchMedia("(max-width: 760px)").matches);
    } catch { /* ignore */ }
    window.addEventListener(COMPANION_EVENT, sync);
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    return () => { window.removeEventListener(COMPANION_EVENT, sync); window.removeEventListener("storage", sync); window.removeEventListener("focus", sync); };
  }, []);

  if (!state || !reading) return null;

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try { window.sessionStorage.setItem("astrapulse:companion-peek", next ? "collapsed" : "open"); } catch { /* ignore */ }
  };

  const name = state.name || (state.species ? PETS[state.species].defaultName : "");

  return (
    <aside className={`companion-peek ${collapsed ? "collapsed" : ""}`} data-expression={reading.expression} aria-label="Wellness companion">
      {!collapsed && (
        <Link href="/dashboard/companion" className="companion-peek-bubble">
          {state.species ? <><b>{reading.headline}</b><span>{reading.speech}</span></> : <><b>Adopt a crew companion</b><span>A cute buddy that reflects your mood and workouts.</span></>}
          <em>Open companion →</em>
        </Link>
      )}
      <div className="companion-peek-pet">
        <Link href="/dashboard/companion" aria-label={state.species ? `Visit ${name}` : "Choose a companion"}>
          {state.species ? <PetAvatar species={state.species} expression={reading.expression} health={reading.health} energy={reading.energy} trackPointer size={86} /> : <span className="companion-peek-egg"><Sparkles size={24} /></span>}
        </Link>
        <button type="button" className="companion-peek-toggle" onClick={toggle} aria-label={collapsed ? "Show companion message" : "Hide companion message"} aria-expanded={!collapsed}>
          <ChevronDown size={13} />
        </button>
      </div>
    </aside>
  );
}
