"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Feather, HeartPulse, Layers, Moon, Radio, Sparkles, Sprout, Star, UsersRound, Waves, Zap } from "lucide-react";
import { ThoughtOrbit } from "@/components/wellness/innerstellar/ThoughtOrbit";
import { TuneMoon } from "@/components/wellness/innerstellar/TuneMoon";
import { DriftingGarden } from "@/components/wellness/innerstellar/DriftingGarden";
import { ListenSignal } from "@/components/wellness/innerstellar/ListenSignal";
import { ConstellationBreath } from "@/components/wellness/innerstellar/ConstellationBreath";
import "./wellness.css";

type MomentId = "restless" | "overloaded" | "company" | "quiet";
type ExperienceId = "thought" | "moon" | "garden" | "signal" | "constellation";

const MOMENTS: { id: MomentId; label: string; detail: string; icon: typeof Zap; experiences: ExperienceId[] }[] = [
  { id: "restless", label: "I feel restless", detail: "Too much energy, nowhere to put it.", icon: Zap, experiences: ["constellation", "moon"] },
  { id: "overloaded", label: "I'm overloaded", detail: "Too many thoughts at once.", icon: Layers, experiences: ["thought", "garden"] },
  { id: "company", label: "I want company", detail: "Feeling a little far from everyone.", icon: UsersRound, experiences: ["signal", "thought"] },
  { id: "quiet", label: "I just want quiet", detail: "No tasks. Just a soft place to be.", icon: Feather, experiences: ["garden", "moon"] },
];

const EXPERIENCES: Record<ExperienceId, { label: string; short: string; intro: string; icon: typeof Star }> = {
  thought: { label: "Send a thought into orbit", short: "Thought", intro: "Type or choose a word, then watch it become a fading star.", icon: Star },
  moon: { label: "Tune a moon", short: "Moon", intro: "Blend wind, soft static, distant radio and lo-fi until it feels comfortable.", icon: Moon },
  garden: { label: "Tend a drifting garden", short: "Garden", intro: "Place a seed on the asteroid and watch something small grow while you pause.", icon: Sprout },
  signal: { label: "Listen for a signal", short: "Signal", intro: "A short transmission from another (fictional) astronaut, with a grounding prompt.", icon: Radio },
  constellation: { label: "Watch a constellation form", short: "Constellation", intro: "Connect stars by following your breath — or draw freely at your own pace.", icon: Sparkles },
};

const ORDER: ExperienceId[] = ["thought", "moon", "garden", "signal", "constellation"];

export function Innerstellar() {
  const [moment, setMoment] = useState<MomentId | null>(null);
  const [experience, setExperience] = useState<ExperienceId | null>(null);
  const [preset, setPreset] = useState<string | undefined>();

  // Deep links from the companion, e.g. /dashboard/innerstellar?exp=moon&preset=lofi
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const exp = params.get("exp") as ExperienceId | null;
    if (exp && exp in EXPERIENCES) {
      setExperience(exp);
      setPreset(params.get("preset") ?? undefined);
    }
  }, []);

  function chooseMoment(id: MomentId) {
    setMoment(id);
    setExperience(MOMENTS.find((m) => m.id === id)!.experiences[0]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function leave() {
    setMoment(null);
    setExperience(null);
    setPreset(undefined);
    window.history.replaceState(null, "", window.location.pathname);
  }

  const activeMoment = MOMENTS.find((m) => m.id === moment) ?? null;
  const recommended = activeMoment?.experiences ?? [];

  return (
    <main className="innerstellar-page">
      <div className="innerstellar-stars" aria-hidden="true" />
      <div className="innerstellar-dome" aria-hidden="true" />

      <header className="orbital-reset-header innerstellar-header">
        <Link href="/dashboard/companion"><ArrowLeft size={17} /> Companion</Link>
        <div className="orbital-reset-brand"><span><HeartPulse size={18} /></span><b>ASTRA</b>PULSE</div>
        <span className="orbital-offline"><i /> NOTHING HERE IS RECORDED</span>
      </header>

      {!experience ? (
        <section className="innerstellar-welcome">
          <p className="companion-eyebrow"><Waves size={13} /> THE OBSERVATORY IS QUIET</p>
          <h1>Innerstellar</h1>
          <p className="innerstellar-lede">You&apos;ve stepped into a dim, peaceful observatory. Nobody is watching the clock. What kind of moment do you need?</p>
          <div className="moment-grid">
            {MOMENTS.map((item, index) => {
              const Icon = item.icon;
              return (
                <button key={item.id} type="button" className="moment-card" onClick={() => chooseMoment(item.id)} style={{ animationDelay: `${150 + index * 90}ms` }}>
                  <span className="moment-icon"><Icon size={20} /></span>
                  <b>“{item.label}”</b>
                  <small>{item.detail}</small>
                  <em>{item.experiences.map((e) => EXPERIENCES[e].short).join(" · ")}</em>
                </button>
              );
            })}
          </div>
          <div className="innerstellar-all">
            <span>Or wander straight to one:</span>
            {ORDER.map((id) => { const Icon = EXPERIENCES[id].icon; return <button key={id} type="button" onClick={() => setExperience(id)}><Icon size={14} /> {EXPERIENCES[id].short}</button>; })}
          </div>
        </section>
      ) : (
        <section className="innerstellar-room" key={experience}>
          <div className="innerstellar-room-head">
            <div>
              <p className="companion-eyebrow">{activeMoment ? activeMoment.label.toUpperCase() : "INNERSTELLAR"}</p>
              <h1>{EXPERIENCES[experience].label}</h1>
              <span>{EXPERIENCES[experience].intro}</span>
            </div>
            <button type="button" className="companion-ghost" onClick={leave}>Choose a different moment</button>
          </div>
          <nav className="exp-tabs" aria-label="Innerstellar experiences">
            {ORDER.map((id) => {
              const Icon = EXPERIENCES[id].icon;
              return (
                <button key={id} type="button" className={`${experience === id ? "active" : ""} ${recommended.includes(id) ? "recommended" : ""}`} aria-current={experience === id} onClick={() => { setExperience(id); setPreset(undefined); }}>
                  <Icon size={15} /> {EXPERIENCES[id].short}
                  {recommended.includes(id) && experience !== id && <i aria-label="suggested" />}
                </button>
              );
            })}
          </nav>
          <div className="exp-frame">
            {experience === "thought" && <ThoughtOrbit />}
            {experience === "moon" && <TuneMoon preset={preset} />}
            {experience === "garden" && <DriftingGarden />}
            {experience === "signal" && <ListenSignal />}
            {experience === "constellation" && <ConstellationBreath />}
          </div>
        </section>
      )}

      <footer className="orbital-reset-footer innerstellar-footer">
        <span>Innerstellar is a calm space, not therapy. Everything runs offline on this device.</span>
        <span>If you&apos;re struggling, please talk to your crew medical officer or flight surgeon.</span>
      </footer>
    </main>
  );
}
