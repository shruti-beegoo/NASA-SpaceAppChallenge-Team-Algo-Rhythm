"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, Brain, Check, Dumbbell, Moon, Radiation, ShieldCheck, Sparkles, Target, TriangleAlert } from "lucide-react";
import { VitalArt } from "@/components/VitalArt";
import type { CountermeasureSim, MentalStateTrend, PredictionData } from "@/types/predictions";

const checkpoints = [0, 7, 30, 60, 90];

function forecastFor(days: number, sim: CountermeasureSim): PredictionData {
  const mitigation = sim.projectedRecoveryPercent / 100;
  const atrophy = Math.max(0, 1.2 + days * 0.038 - days * 0.021 * mitigation);
  const radiation = Math.max(0.05, days * (sim.radiationShield ? 0.14 : 0.19));
  const cognitive = Math.min(100, Math.round(18 + days * 0.43 - (sim.optimizeSleep ? 19 : 0) - sim.increaseExerciseMin * 0.22));
  const mentalStateTrend: MentalStateTrend = cognitive >= 70 ? "alert" : cognitive >= 42 ? "warning" : "nominal";
  return {
    timestamp: `Mission day +${days}`,
    rangeInDays: days,
    physicalAtrophyPercent: Number(atrophy.toFixed(1)),
    accumulativeRadiationMSv: Number(radiation.toFixed(2)),
    cognitiveDriftAlertScore: cognitive,
    mentalStateTrend,
    adaptiveMtgSteps: days >= 60 ? ["Add a 15-minute sleep-shift rehearsal", "Review ARED resistance prescription", "Schedule a flight-surgeon trend review"] : ["Keep the 120-minute exercise mandate visible", "Protect the next sleep block", "Repeat HRV and PVT checks at the next window"],
  };
}

export default function HealthPrognosisForecast() {
  const [days, setDays] = useState(30);
  const [sim, setSim] = useState<CountermeasureSim>({ increaseExerciseMin: 0, optimizeSleep: false, radiationShield: false, projectedRecoveryPercent: 0 });
  const projection = useMemo(() => forecastFor(days, sim), [days, sim]);
  const statusLabel = projection.mentalStateTrend === "alert" ? "PREPARE NOW" : projection.mentalStateTrend === "warning" ? "WATCH TRAJECTORY" : "NOMINAL TRAJECTORY";
  const statusColor = projection.mentalStateTrend === "alert" ? "rose" : projection.mentalStateTrend === "warning" ? "amber" : "emerald";
  const toggleExercise = () => setSim((current) => ({ ...current, increaseExerciseMin: current.increaseExerciseMin ? 0 : 20, projectedRecoveryPercent: current.increaseExerciseMin ? current.projectedRecoveryPercent - 28 : current.projectedRecoveryPercent + 28 }));
  const toggleSleep = () => setSim((current) => ({ ...current, optimizeSleep: !current.optimizeSleep, projectedRecoveryPercent: current.optimizeSleep ? current.projectedRecoveryPercent - 22 : current.projectedRecoveryPercent + 22 }));
  const toggleShield = () => setSim((current) => ({ ...current, radiationShield: !current.radiationShield }));

  return (
    <main className="forecast-page">
      <header className="forecast-topbar"><Link href="/dashboard"><ArrowLeft size={17} /> Health dashboard</Link><span><Sparkles size={15} /> ARES III · TRAJECTORY ENGINE</span><b>DEMO PREDICTION MODE</b></header>
      <section className="forecast-hero"><div><p className="eyebrow">PROGNOSTIC BIOSPHERE & COGNITIVE FORECAST</p><h1>Prepare for the trajectory ahead.</h1><p>Explore how exercise, sleep, and shielding choices could influence physical resilience and cognitive readiness during a long-duration mission.</p></div><span className={`forecast-status ${statusColor}`}><i /> {statusLabel}</span></section>

      <section className="forecast-timeline forecast-card cx-card" data-art="mint"><div className="card-banner" aria-hidden="true"><VitalArt id="timeline" /></div><div className="forecast-section-title"><div><p className="eyebrow">TIME-TRAVEL CONTROLLER</p><h2>Scrub the next 90 days</h2></div><strong>+{days} DAYS</strong></div><input aria-label="Forecast days" type="range" min="0" max="90" step="1" value={days} onChange={(event) => setDays(Number(event.target.value))} /><div className="forecast-checkpoints">{checkpoints.map((point) => <button type="button" key={point} className={days === point ? "selected" : ""} onClick={() => setDays(point)}>{point === 0 ? "Current" : `+${point} days`}</button>)}</div></section>

      <section className="forecast-grid">
        <article className="forecast-card prognosis-card cx-card" data-art="mint"><div className="card-banner" aria-hidden="true"><VitalArt id="muscle" /></div><div className="forecast-card-icon green"><Dumbbell size={20} /></div><p className="eyebrow">PHYSICAL RESILIENCE</p><h2>{projection.physicalAtrophyPercent}% projected atrophy</h2><p>Estimated muscle and bone resilience drift if current countermeasure habits continue.</p><div className="forecast-meter"><span style={{ width: `${Math.min(100, projection.physicalAtrophyPercent * 15)}%` }} /></div><small><TriangleAlert size={13} /> {projection.physicalAtrophyPercent > 3 ? "Bone resorption threat: review countermeasures" : "Within monitored demonstration range"}</small></article>
        <article className="forecast-card prognosis-card cx-card" data-art="amber"><div className="card-banner" aria-hidden="true"><VitalArt id="radiation" /></div><div className="forecast-card-icon amber"><Radiation size={20} /></div><p className="eyebrow">SPACE-HAZARD EXPOSURE</p><h2>{projection.accumulativeRadiationMSv} mSv</h2><p>Estimated cumulative radiation dose over this forecast window from GCR and SPE exposure.</p><div className="forecast-meter amber-meter"><span style={{ width: `${Math.min(100, projection.accumulativeRadiationMSv / 0.5 * 100)}%` }} /></div><small><ShieldCheck size={13} /> Shielding scenario: {sim.radiationShield ? "bolstered" : "nominal"}</small></article>
        <article className="forecast-card prognosis-card cx-card" data-art="rose"><div className="card-banner" aria-hidden="true"><VitalArt id="brain" /></div><div className="forecast-card-icon rose"><Brain size={20} /></div><p className="eyebrow">COGNITIVE DRIFT INDEX</p><h2>{projection.cognitiveDriftAlertScore}/100</h2><p>Demonstration score combining fatigue load, sleep protection, and isolation effects.</p><div className="forecast-meter rose-meter"><span style={{ width: `${projection.cognitiveDriftAlertScore}%` }} /></div><small><Target size={13} /> {projection.mentalStateTrend === "nominal" ? "Cognitive readiness stable" : "Schedule a PVT and mental-health check-in"}</small></article>
      </section>

      <section className="forecast-grid lower"><article className="forecast-card preparedness-card cx-card" data-art="cyan"><div className="card-banner" aria-hidden="true"><VitalArt id="checklist" /></div><div className="forecast-section-title"><div><p className="eyebrow">COGNITIVE DRIFT & PSYCHOLOGICAL PREPAREDNESS</p><h2>Prepare before the dip</h2></div><Brain size={21} /></div><p className="forecast-intro">At +{days} days, the trajectory engine recommends these preparation steps for the astronaut and flight surgeon.</p><div className="prep-list">{projection.adaptiveMtgSteps.map((step) => <div key={step}><Check size={16} /> <span>{step}</span></div>)}</div></article>
        <article className="forecast-card simulator-card cx-card" data-art="orange"><div className="card-banner" aria-hidden="true"><VitalArt id="sim" /></div><div className="forecast-section-title"><div><p className="eyebrow">WHAT-IF COUNTERMEASURE SIMULATOR</p><h2>Change the trajectory</h2></div><Sparkles size={21} /></div><button type="button" className={sim.increaseExerciseMin ? "sim-toggle active" : "sim-toggle"} onClick={toggleExercise}><Dumbbell size={17} /><span><b>+20 min ARED resistance</b><small>Reduce muscle and bone drift</small></span><i>{sim.increaseExerciseMin ? "ON" : "OFF"}</i></button><button type="button" className={sim.optimizeSleep ? "sim-toggle active" : "sim-toggle"} onClick={toggleSleep}><Moon size={17} /><span><b>Protect an extra sleep block</b><small>Lower cognitive drift risk</small></span><i>{sim.optimizeSleep ? "ON" : "OFF"}</i></button><button type="button" className={sim.radiationShield ? "sim-toggle active" : "sim-toggle"} onClick={toggleShield}><Radiation size={17} /><span><b>Bolster radiation shielding</b><small>Reduce projected exposure</small></span><i>{sim.radiationShield ? "ON" : "OFF"}</i></button><div className="simulation-result"><strong>{sim.projectedRecoveryPercent > 0 ? `Mitigation impact: +${sim.projectedRecoveryPercent}% resilience` : "No countermeasures simulated yet"}</strong><span>Toggle a countermeasure to see the forecast update.</span></div></article></section>
    </main>
  );
}
