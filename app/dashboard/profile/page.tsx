"use client";

import Link from "next/link";
import { useState } from "react";
import { GroundCommsPanel } from "@/components/GroundCommsPanel";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Dumbbell,
  HeartPulse,
  MapPin,
  Radio,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

const missionFacts = [
  { label: "Mission", value: "ARES III", icon: Radio },
  { label: "Role", value: "Flight Engineer", icon: Activity },
  { label: "Mission day", value: "142", icon: CalendarDays },
  { label: "Current location", value: "Mars transit habitat", icon: MapPin },
];

const bodyZones = {
  head: { label: "Neuro & behavioral", status: "observe", title: "Cognitive alertness", value: "238 ms", detail: "Reaction-time trend remains inside the prototype watch band. Review sleep quality before critical tasks." },
  chest: { label: "Cardiovascular", status: "stable", title: "Cardiovascular load", value: "118/76 mmHg", detail: "Blood pressure is close to Maya's in-mission baseline with no dizziness reported." },
  abdomen: { label: "Hydration & metabolic", status: "observe", title: "Fluid-shift context", value: "286 mOsm/kg", detail: "Hydration trend is being watched because reduced thirst can increase kidney-stone risk in microgravity." },
  leftArm: { label: "Upper-limb function", status: "stable", title: "Range of motion", value: "96% baseline", detail: "No simulated movement limitation detected in the latest countermeasure check." },
  rightArm: { label: "Skin monitoring", status: "stable", title: "Suit-contact scan", value: "Clear", detail: "No new simulated irritation signal is associated with the current suit-contact zones." },
  leftLeg: { label: "Bone & muscle", status: "attention", title: "Lower-limb loading", value: "−0.8% baseline", detail: "Exercise compliance is the primary mitigation. Complete the prescribed resistance block today." },
  rightLeg: { label: "Exercise countermeasure", status: "stable", title: "ARED / treadmill", value: "Pending today", detail: "Select at least two exercises in the countermeasure tracker to complete the daily mandate." },
} as const;
type BodyZone = keyof typeof bodyZones;

function Sparkline({ points, tone = "mint" }: { points: string; tone?: "mint" | "blue" }) {
  return (
    <svg className={`crew-sparkline ${tone}`} viewBox="0 0 104 32" role="img" aria-label="Recent telemetry trend">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="101" cy={points.split(" ").at(-1)?.split(",")[1] ?? 16} r="2.5" fill="currentColor" />
    </svg>
  );
}

export default function CrewProfilePage() {
  const [emergencyActive, setEmergencyActive] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [missionDay, setMissionDay] = useState(142);
  const [selectedZone, setSelectedZone] = useState<BodyZone>("chest");
  const [scanRotation, setScanRotation] = useState({ x: 0, y: 0 });

  const timelineNote = missionDay < 90
    ? "Early transit adaptation window"
    : missionDay < 180
      ? "Current phase · monitor hydration and countermeasures"
      : "Extended transit · review cumulative exposure trends";
  const selectedZoneData = bodyZones[selectedZone];
  const scanTransform = `rotateX(${scanRotation.x}deg) rotateY(${scanRotation.y}deg)`;

  return (
    <main className="crew-profile-page">
      <div className="crew-profile-stars" aria-hidden="true" />
      <header className="crew-profile-topbar">
        <Link className="crew-profile-back" href="/dashboard"><ArrowLeft size={16} /> Back to dashboard</Link>
        <div className="crew-profile-mission"><Radio size={14} /> ARES III <span /> MISSION CONTROL</div>
        <span className="crew-profile-live"><i /> PROFILE ACTIVE</span>
      </header>

      <div className="crew-telemetry-ticker" aria-label="Live orbital telemetry">
        <div><span>CABIN CO₂ 0.04%</span><span>RADIATION SHIELDING OPTIMAL</span><span>SOLAR FLARE INDEX LOW</span><span>LINK LATENCY 1.8 s</span><span>CREW BIOSYNC NOMINAL</span></div>
      </div>

      {emergencyActive && (
        <div className="crew-emergency-banner" role="alert">
          <AlertTriangle size={18} /><div><b>DEMO EVA EMERGENCY SIMULATION ACTIVE</b><span>AI Medical Board notified · suit telemetry channel prioritized</span></div><button type="button" onClick={() => setEmergencyActive(false)} aria-label="Dismiss emergency simulation"><X size={16} /></button>
        </div>
      )}

      <section className="crew-profile-hero">
        <div className="crew-profile-copy">
          <p className="eyebrow">CREW MEMBER PROFILE · ARES III</p>
          <h1>Maya Khan</h1>
          <p className="crew-profile-role">Flight Engineer · EVA systems &amp; onboard health operations</p>
          <div className={`crew-profile-status ${emergencyActive ? "alert" : ""}`}><CheckCircle2 size={17} /> {emergencyActive ? "Emergency simulation · board notified" : "On duty · cleared for scheduled operations"}</div>
          <p className="crew-profile-intro">Maya supports spacecraft systems, daily countermeasures, and first-line health monitoring for the crew during the Mars transit phase.</p>
          <div className="crew-quick-actions" aria-label="Quick mission actions">
            <button type="button" className="crew-quick-action emergency" onClick={() => setEmergencyActive((active) => !active)}><AlertTriangle size={15} /> {emergencyActive ? "End demo emergency" : "Simulate EVA emergency"}</button>
            <Link className="crew-quick-action" href="/dashboard/skin"><Sparkles size={15} /> Run Skin AI scan</Link>
            <Link className="crew-quick-action" href="/dashboard/exercise"><Dumbbell size={15} /> Log countermeasures</Link>
          </div>
        </div>
        <div className="crew-profile-portrait-wrap">
          <div className="crew-profile-orbit orbit-one" /><div className="crew-profile-orbit orbit-two" /><div className="crew-profile-portrait-glow" />
          <img src="/images/floating-astronaut.png" alt="Astronaut visual for Maya Khan's crew profile" className="crew-profile-portrait" />
          <span className="crew-profile-id">MK · 03</span>
        </div>
      </section>

      <section className="crew-profile-facts" aria-label="Mission profile details">
        {missionFacts.map(({ label, value, icon: Icon }) => {
          const content = <><span><Icon size={16} /></span><div><small>{label}</small><b>{label === "Mission day" ? missionDay : value}</b></div></>;
          return label === "Mission day"
            ? <button type="button" className="crew-fact-button" key={label} onClick={() => setTimelineOpen(true)} aria-label="Open mission day timeline">{content}</button>
            : <article key={label}>{content}</article>;
        })}
      </section>

      <section className="body-scan-section" aria-labelledby="body-scan-title">
        <div className="body-scan-heading"><div><p className="eyebrow">3D WELLNESS MAP · SIMULATED SENSOR FUSION</p><h2 id="body-scan-title">Astronaut body scan</h2><p>Move your cursor across the model to inspect mission-health zones. Green is stable, yellow is watch, and red is attention.</p></div><span className="body-scan-live"><i /> LIVE MODEL</span></div>
        <div className="body-scan-layout">
          <div className="body-scan-stage" onPointerMove={(event) => { const rect = event.currentTarget.getBoundingClientRect(); setScanRotation({ x: ((event.clientY - rect.top) / rect.height - .5) * -16, y: ((event.clientX - rect.left) / rect.width - .5) * 24 }); }} onPointerLeave={() => setScanRotation({ x: 0, y: 0 })} aria-label="Interactive 3D astronaut wellness model">
            <div className="body-scan-grid" />
            <div className="body-scan-avatar" style={{ transform: scanTransform }}>
              <button type="button" className="scan-zone scan-head zone-yellow" onClick={() => setSelectedZone("head")} aria-label="Inspect neuro and behavioral zone" />
              <div className="scan-neck" />
              <button type="button" className="scan-zone scan-chest zone-green" onClick={() => setSelectedZone("chest")} aria-label="Inspect cardiovascular zone" />
              <button type="button" className="scan-zone scan-abdomen zone-yellow" onClick={() => setSelectedZone("abdomen")} aria-label="Inspect hydration zone" />
              <button type="button" className="scan-zone scan-arm scan-arm-left zone-green" onClick={() => setSelectedZone("leftArm")} aria-label="Inspect left upper-limb zone" />
              <button type="button" className="scan-zone scan-arm scan-arm-right zone-green" onClick={() => setSelectedZone("rightArm")} aria-label="Inspect right upper-limb zone" />
              <button type="button" className="scan-zone scan-leg scan-leg-left zone-red" onClick={() => setSelectedZone("leftLeg")} aria-label="Inspect left leg bone and muscle zone" />
              <button type="button" className="scan-zone scan-leg scan-leg-right zone-green" onClick={() => setSelectedZone("rightLeg")} aria-label="Inspect right leg exercise zone" />
            </div>
            <span className="body-scan-hint">DRAG / MOVE CURSOR TO ROTATE</span>
          </div>
          <aside className="body-scan-detail">
            <div className="body-scan-detail-top"><span className={`scan-status-dot ${selectedZoneData.status}`} /><span>{selectedZoneData.status === "stable" ? "STABLE" : selectedZoneData.status === "observe" ? "WATCH" : "ATTENTION"}</span><small>ZONE SELECTED</small></div>
            <p className="eyebrow">{selectedZoneData.label}</p><h3>{selectedZoneData.title}</h3><strong>{selectedZoneData.value}</strong><p>{selectedZoneData.detail}</p>
            <div className="body-scan-legend"><span><i className="legend-green" /> Stable</span><span><i className="legend-yellow" /> Watch</span><span><i className="legend-red" /> Attention</span></div>
            <p className="body-scan-disclaimer">Prototype wellness visualization. It does not diagnose disease or replace flight-surgeon protocols.</p>
          </aside>
        </div>
      </section>

      <section className="crew-profile-grid">
        <article className="crew-profile-card crew-health-card">
          <div className="crew-card-heading"><div><p className="eyebrow">LIVE HEALTH SNAPSHOT</p><h2>Within personal range</h2></div><ShieldCheck size={21} /></div>
          <div className="crew-health-reading"><span><HeartPulse size={17} /> Blood pressure</span><Sparkline points="2,24 15,21 27,23 39,16 52,18 64,12 76,15 89,9 101,11" /><strong>118/76 <small>mmHg</small></strong></div>
          <div className="crew-health-reading"><span><Activity size={17} /> Pulse</span><Sparkline points="2,17 15,15 27,18 39,12 52,16 64,10 76,13 89,8 101,11" tone="blue" /><strong>64 <small>bpm</small></strong></div>
          <Link className="crew-profile-action" href="/dashboard#measurements">Review health dashboard <ArrowLeft size={14} className="flip-arrow" /></Link>
        </article>
        <article className="crew-profile-card">
          <div className="crew-card-heading"><div><p className="eyebrow">CURRENT SHIFT</p><h2>Transit operations</h2></div><Clock3 size={21} /></div>
          <div className="crew-shift-row"><span>Shift window</span><b>06:00 – 18:00 UTC</b></div>
          <div className="crew-shift-row"><span>Next mandatory exercise</span><b>14:00 UTC</b></div>
          <div className="crew-shift-row"><span>Countermeasure status</span><b className="safe-text"><Dumbbell size={14} /> Pending today</b></div>
          <Link className="crew-profile-action" href="/dashboard/exercise">Open exercise tracker <ArrowLeft size={14} className="flip-arrow" /></Link>
        </article>
      </section>

      <GroundCommsPanel />

      <p className="crew-profile-disclaimer">Prototype crew profile · medical indicators are simulated for the NASA Space Apps Challenge demonstration.</p>

      {timelineOpen && (
        <div className="crew-timeline-overlay" role="dialog" aria-modal="true" aria-labelledby="timeline-title">
          <div className="crew-timeline-drawer">
            <button type="button" className="crew-timeline-close" onClick={() => setTimelineOpen(false)} aria-label="Close mission timeline"><X size={18} /></button>
            <p className="eyebrow">MISSION PROGRESSION</p><h2 id="timeline-title">Mission day {missionDay}</h2><p className="crew-timeline-note">{timelineNote}</p>
            <input className="crew-timeline-slider" type="range" min="1" max="365" value={missionDay} onChange={(event) => setMissionDay(Number(event.target.value))} aria-label="Mission day timeline" />
            <div className="crew-timeline-scale"><span>DAY 1</span><b>DAY {missionDay}</b><span>DAY 365</span></div>
            <div className="crew-timeline-events"><span><i /> Launch &amp; baseline</span><span><i /> Current health monitoring</span><span><i /> Mars orbital insertion</span></div>
          </div>
        </div>
      )}
    </main>
  );
}
