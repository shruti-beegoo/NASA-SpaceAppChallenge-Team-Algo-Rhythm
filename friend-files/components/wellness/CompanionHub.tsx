"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BatteryMedium,
  BookHeart,
  Check,
  Droplets,
  Dumbbell,
  Gamepad2,
  HeartPulse,
  Moon,
  Music2,
  PencilLine,
  Radio,
  Shuffle,
  Smile,
  Sparkles,
  Sprout,
  Star,
  Stethoscope,
  Telescope,
  UsersRound,
  Wind,
  X,
} from "lucide-react";
import { PetAvatar } from "@/components/wellness/PetAvatar";
import {
  COMPANION_EVENT,
  MOODS,
  PETS,
  loadCompanion,
  readCompanion,
  recordCare,
  saveCompanion,
  type CompanionState,
  type CrewMood,
  type DemoScenario,
  type PetSpecies,
  type Suggestion,
} from "@/lib/companion";
import "./wellness.css";

const SUGGESTION_ICONS: Record<Suggestion["icon"], typeof Music2> = {
  music: Music2, breath: Wind, game: Gamepad2, dumbbell: Dumbbell, signal: Radio, sprout: Sprout, star: Star,
  crew: UsersRound, water: Droplets, window: Telescope, journal: BookHeart, moon: Moon, stretch: Dumbbell, medical: Stethoscope,
};

const SCENARIOS: { id: DemoScenario; label: string }[] = [
  { id: "live", label: "Live data" },
  { id: "thriving", label: "Thriving" },
  { id: "missed-workouts", label: "Missed workouts" },
  { id: "low-mood", label: "Low mood" },
];

type Heart = { id: number; x: number; y: number; glyph: string };

function useCompanion() {
  const [state, setState] = useState<CompanionState | null>(null);
  useEffect(() => {
    const sync = () => setState(loadCompanion());
    sync();
    window.addEventListener(COMPANION_EVENT, sync);
    window.addEventListener("storage", sync);
    window.addEventListener("focus", sync);
    return () => { window.removeEventListener(COMPANION_EVENT, sync); window.removeEventListener("storage", sync); window.removeEventListener("focus", sync); };
  }, []);
  const update = useCallback((next: CompanionState) => { saveCompanion(next); setState(next); }, []);
  return [state, update] as const;
}

function useTypewriter(text: string) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(text); return; }
    setShown("");
    let index = 0;
    const id = window.setInterval(() => {
      index += 1;
      setShown(text.slice(0, index));
      if (index >= text.length) window.clearInterval(id);
    }, 22);
    return () => window.clearInterval(id);
  }, [text]);
  return shown;
}

function Meter({ label, value, icon: Icon, tone, hint }: { label: string; value: number; icon: typeof HeartPulse; tone: string; hint: string }) {
  return (
    <div className="companion-meter" data-tone={tone} title={hint}>
      <span className="companion-meter-label"><Icon size={14} /> {label}</span>
      <div className="companion-meter-track" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={label}>
        <i style={{ width: `${value}%` }} />
      </div>
      <b>{value}</b>
      <small>{hint}</small>
    </div>
  );
}

function PetPicker({ initial, onClose, onAdopt }: { initial: CompanionState; onClose?: () => void; onAdopt: (species: PetSpecies, name: string) => void }) {
  const [species, setSpecies] = useState<PetSpecies>(initial.species ?? "mochi");
  const [name, setName] = useState(initial.name || PETS[initial.species ?? "mochi"].defaultName);
  const [touchedName, setTouchedName] = useState(Boolean(initial.name));
  const choose = (next: PetSpecies) => {
    setSpecies(next);
    if (!touchedName) setName(PETS[next].defaultName);
  };
  return (
    <div className="pet-picker-overlay" role="dialog" aria-modal="true" aria-labelledby="pet-picker-title">
      <div className="pet-picker">
        {onClose && <button type="button" className="pet-picker-close" onClick={onClose} aria-label="Close"><X size={18} /></button>}
        <p className="companion-eyebrow"><Sparkles size={13} /> CHOOSE YOUR CREW COMPANION</p>
        <h2 id="pet-picker-title">Who's flying with you?</h2>
        <span className="pet-picker-sub">Your companion mirrors how you're doing — workouts keep it strong, check-ins tell it how you feel. Everything stays on this device.</span>
        <div className="pet-picker-grid" role="radiogroup" aria-label="Companion species">
          {(Object.keys(PETS) as PetSpecies[]).map((id) => (
            <button key={id} type="button" role="radio" aria-checked={species === id} className={`pet-option ${species === id ? "selected" : ""}`} onClick={() => choose(id)}>
              <PetAvatar species={id} expression={species === id ? "joyful" : "content"} size={96} />
              <b>{PETS[id].label}</b>
              <small>{PETS[id].kind}</small>
              <em>{PETS[id].blurb}</em>
            </button>
          ))}
        </div>
        <label className="pet-name-field">
          <span>Name your companion</span>
          <input value={name} maxLength={18} onChange={(event) => { setName(event.target.value); setTouchedName(true); }} placeholder={PETS[species].defaultName} />
        </label>
        <button type="button" className="companion-primary" onClick={() => onAdopt(species, name.trim() || PETS[species].defaultName)}>
          <HeartPulse size={17} /> {initial.species ? "Switch companion" : `Adopt ${name.trim() || PETS[species].defaultName}`}
        </button>
      </div>
    </div>
  );
}

export function CompanionHub() {
  const [state, update] = useCompanion();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [boop, setBoop] = useState(0);
  const [editingName, setEditingName] = useState(false);
  const [thanks, setThanks] = useState<string | null>(null);
  const heartId = useRef(0);
  const [, setTick] = useState(0);

  // Re-evaluate every minute so the "late in the day" workout rule can kick in while the page is open.
  useEffect(() => { const id = window.setInterval(() => setTick((v) => v + 1), 60_000); return () => window.clearInterval(id); }, []);

  const reading = useMemo(() => (state ? readCompanion(state) : null), [state]);
  const speech = useTypewriter(thanks ?? reading?.speech ?? "");

  const spawnHearts = useCallback((x: number, y: number, count = 5) => {
    const glyphs = ["♥", "✦", "♥", "★", "♥"];
    const next = Array.from({ length: count }, (_, i) => ({ id: heartId.current++, x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 20, glyph: glyphs[i % glyphs.length] }));
    setHearts((current) => [...current, ...next]);
    window.setTimeout(() => setHearts((current) => current.filter((heart) => !next.some((n) => n.id === heart.id))), 1400);
  }, []);

  if (!state || !reading) {
    return <main className="companion-page"><div className="companion-loading"><Sparkles size={20} /> Waking your companion…</div></main>;
  }

  const species = state.species;
  const name = state.name || (species ? PETS[species].defaultName : "Companion");

  function pet(event: ReactPointerEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    spawnHearts(event.clientX - box.left, event.clientY - box.top);
    setBoop(Date.now());
  }

  function checkIn(mood: CrewMood) {
    if (!state) return;
    update({ ...state, scenario: "live", moods: [{ at: new Date().toISOString(), mood }, ...state.moods].slice(0, 40) });
    setThanks(null);
    setBoop(Date.now());
  }

  function didOffline(suggestion: Suggestion) {
    recordCare(`offline:${suggestion.id}`);
    setThanks(`Thank you for doing “${suggestion.title.toLowerCase()}” — I feel a little lighter already. 💛`);
    setBoop(Date.now());
    spawnHearts(160, 120, 7);
    window.setTimeout(() => setThanks(null), 6000);
  }

  const lastMood = reading.latestMood ? MOODS.find((m) => m.id === reading.latestMood!.mood) : null;
  const healthHint = reading.exercise.hasData ? `${reading.exercise.todayMinutes}/${reading.exercise.target} min today` : "Log workouts to track";

  return (
    <main className="companion-page">
      <div className="companion-stars" aria-hidden="true" />
      <header className="orbital-reset-header companion-header">
        <Link href="/dashboard"><ArrowLeft size={17} /> Health dashboard</Link>
        <div className="orbital-reset-brand"><span><HeartPulse size={18} /></span><b>ASTRA</b>PULSE</div>
        <span className="orbital-offline"><i /> STORED ON DEVICE</span>
      </header>

      <section className="companion-heading">
        <div>
          <p className="companion-eyebrow">CREW WELLNESS · MENTAL HEALTH CHECK-IN</p>
          <h1>{species ? <>Your companion, <em>{name}</em></> : "Meet your companion"}</h1>
          <span>A friendly mirror for how you&apos;re doing. Not a diagnosis — just a gentle nudge toward things that help.</span>
        </div>
        <nav className="companion-quicklinks" aria-label="Wellness spaces">
          <Link href="/dashboard/innerstellar"><Telescope size={15} /> Innerstellar</Link>
          <Link href="/dashboard/wellness"><Gamepad2 size={15} /> Orbital Reset</Link>
          <Link href="/dashboard/exercise"><Dumbbell size={15} /> Exercise</Link>
        </nav>
      </section>

      <section className="companion-grid">
        <article className="companion-stage-card" data-expression={reading.expression}>
          <div className="companion-stage-top">
            <span className="companion-state-pill" data-expression={reading.expression}><i /> {reading.headline.split(" · ")[1]}</span>
            {species && <button type="button" className="companion-ghost" onClick={() => setPickerOpen(true)}><Shuffle size={14} /> Change pet</button>}
          </div>

          <div className="companion-bubble" aria-live="polite">
            <p>{speech}<span className="companion-caret" /></p>
          </div>

          {species ? (
            <button type="button" className="companion-stage" onPointerDown={pet} aria-label={`Pet ${name}`}>
              <span className="companion-orbit orbit-a" aria-hidden="true" />
              <span className="companion-orbit orbit-b" aria-hidden="true" />
              <span className="companion-halo" aria-hidden="true" />
              <PetAvatar species={species} expression={reading.expression} health={reading.health} energy={reading.energy} trackPointer boop={boop} size="min(300px, 70vw)" label={`${name} is feeling ${reading.expression}`} />
              {hearts.map((heart) => <span key={heart.id} className="companion-heart" style={{ left: heart.x, top: heart.y }}>{heart.glyph}</span>)}
              <small className="companion-stage-hint">Tap to give {name} a pat</small>
            </button>
          ) : (
            <div className="companion-stage empty">
              <button type="button" className="companion-egg" onClick={() => setPickerOpen(true)}><Sparkles size={26} /><b>Choose a companion</b></button>
            </div>
          )}

          <div className="companion-name-row">
            {editingName ? (
              <form onSubmit={(event) => { event.preventDefault(); setEditingName(false); }}>
                <input autoFocus maxLength={18} defaultValue={name} onBlur={(event) => { update({ ...state, name: event.target.value.trim() }); setEditingName(false); }} aria-label="Companion name" />
                <button type="submit" aria-label="Save name"><Check size={15} /></button>
              </form>
            ) : (
              <button type="button" className="companion-name" onClick={() => setEditingName(true)} disabled={!species}>
                <b>{name}</b><small>{species ? PETS[species].kind : "No companion yet"}</small><PencilLine size={13} />
              </button>
            )}
          </div>

          <div className="companion-meters">
            <Meter label="Health" value={reading.health} icon={HeartPulse} tone="health" hint={healthHint} />
            <Meter label="Mood" value={reading.happiness} icon={Smile} tone="mood" hint={lastMood ? `You felt ${lastMood.label.toLowerCase()}` : "No check-in yet"} />
            <Meter label="Energy" value={reading.energy} icon={BatteryMedium} tone="energy" hint="Health + mood together" />
          </div>
        </article>

        <div className="companion-side">
          <article className="companion-card">
            <p className="companion-eyebrow">DAILY CHECK-IN</p>
            <h2>How are you feeling right now?</h2>
            <span className="companion-card-sub">{name} will feel it with you. Your answer is stored only on this device.</span>
            <div className="mood-grid" role="radiogroup" aria-label="Current mood">
              {MOODS.map((mood) => (
                <button key={mood.id} type="button" role="radio" aria-checked={reading.latestMood?.mood === mood.id && state.scenario === "live"} data-tone={mood.tone} className={reading.latestMood?.mood === mood.id && state.scenario === "live" ? "selected" : ""} onClick={() => checkIn(mood.id)}>
                  <span aria-hidden="true">{mood.emoji}</span>{mood.label}
                </button>
              ))}
            </div>
          </article>

          <article className="companion-card">
            <p className="companion-eyebrow">WHY {name.toUpperCase()} FEELS THIS WAY</p>
            <ul className="companion-reasons">
              {reading.reasons.map((reason) => <li key={reason}>{reason}</li>)}
            </ul>
          </article>

          <article className="companion-card">
            <p className="companion-eyebrow">RECENT CHECK-INS</p>
            {state.moods.length === 0 ? (
              <span className="companion-card-sub">Your check-ins will appear here as a little mood trail.</span>
            ) : (
              <ol className="mood-trail">
                {state.moods.slice(0, 7).reverse().map((entry) => {
                  const mood = MOODS.find((m) => m.id === entry.mood)!;
                  const when = new Date(entry.at);
                  return (
                    <li key={entry.at} data-tone={mood.tone} title={`${mood.label} · ${when.toLocaleString()}`}>
                      <span aria-hidden="true">{mood.emoji}</span>
                      <small>{when.toLocaleDateString(undefined, { weekday: "short" })} {when.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</small>
                    </li>
                  );
                })}
              </ol>
            )}
          </article>
        </div>
      </section>

      <section className="companion-card companion-suggestions">
        <div className="companion-suggestions-head">
          <div>
            <p className="companion-eyebrow">LET&apos;S FEEL BETTER TOGETHER</p>
            <h2>{name}&apos;s suggestions for right now</h2>
          </div>
          <span className="companion-card-sub">Picked for {lastMood ? `feeling ${lastMood.label.toLowerCase()}` : "today"}{reading.exercise.missedDays > 0 ? " and missed workouts" : ""}.</span>
        </div>
        <div className="suggestion-grid">
          {reading.suggestions.map((suggestion, index) => {
            const Icon = SUGGESTION_ICONS[suggestion.icon];
            const body = (
              <>
                <span className="suggestion-icon"><Icon size={19} /></span>
                <span className="suggestion-copy"><b>{suggestion.title}</b><small>{suggestion.detail}</small></span>
              </>
            );
            return suggestion.href ? (
              <Link key={suggestion.id} href={suggestion.href} className="suggestion-card" data-kind={suggestion.icon === "medical" ? "medical" : "app"} style={{ animationDelay: `${index * 60}ms` }}>
                {body}<ArrowUpRight className="suggestion-go" size={17} />
              </Link>
            ) : (
              <div key={suggestion.id} className="suggestion-card" data-kind={suggestion.icon === "medical" ? "medical" : "offline"} style={{ animationDelay: `${index * 60}ms` }}>
                {body}
                {suggestion.icon !== "medical" && <button type="button" onClick={() => didOffline(suggestion)}><Check size={14} /> I did this</button>}
              </div>
            );
          })}
        </div>
      </section>

      <section className="companion-demo">
        <div>
          <p className="companion-eyebrow">PRESENTATION MODE</p>
          <span>Preview how {name} reacts without changing real logs.</span>
        </div>
        <div className="companion-segment" role="radiogroup" aria-label="Demo scenario">
          {SCENARIOS.map((scenario) => (
            <button key={scenario.id} type="button" role="radio" aria-checked={state.scenario === scenario.id} className={state.scenario === scenario.id ? "active" : ""} onClick={() => update({ ...state, scenario: scenario.id })}>{scenario.label}</button>
          ))}
        </div>
      </section>

      <footer className="orbital-reset-footer companion-footer">
        <span>Prototype wellbeing support — not a medical or psychological assessment.</span>
        <span>If you feel persistently low, unsafe, or overwhelmed, contact your crew medical officer or flight surgeon.</span>
      </footer>

      {(pickerOpen || !species) && (
        <PetPicker
          initial={state}
          onClose={species ? () => setPickerOpen(false) : undefined}
          onAdopt={(nextSpecies, nextName) => { update({ ...state, species: nextSpecies, name: nextName }); setPickerOpen(false); setBoop(Date.now()); }}
        />
      )}
    </main>
  );
}
