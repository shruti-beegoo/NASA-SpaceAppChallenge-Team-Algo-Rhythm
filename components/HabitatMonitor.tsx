"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Droplets,
  ExternalLink,
  Fan,
  Gauge,
  HeartPulse,
  Play,
  Radio,
  Radiation,
  RotateCcw,
  ShieldCheck,
  Thermometer,
  TriangleAlert,
  Wind,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const CHECKLIST_KEY = "astrapulse:habitat-checks:v1";

const routineChecks = [
  { id: "morning-air", time: "07:30", title: "Morning atmosphere sweep", detail: "Verify compartment O₂, CO₂, pressure, temperature, and humidity." },
  { id: "portable-co2", time: "13:00", title: "Portable CO₂ survey", detail: "Check exercise and sleep areas for localized accumulation." },
  { id: "water-quality", time: "18:30", title: "Water-quality verification", detail: "Review conductivity sensor and microbial sample status." },
  { id: "sleep-cabin", time: "21:00", title: "Sleep-cabin environment", detail: "Confirm airflow, temperature, noise, and CO₂ before rest." },
] as const;

const nominalTrend = [
  { time: "00:00", co2: 2.2, oxygen: 20.9, humidity: 43 },
  { time: "02:00", co2: 2.3, oxygen: 20.9, humidity: 44 },
  { time: "04:00", co2: 2.4, oxygen: 20.8, humidity: 44 },
  { time: "06:00", co2: 2.5, oxygen: 20.9, humidity: 45 },
  { time: "08:00", co2: 2.6, oxygen: 20.8, humidity: 45 },
  { time: "10:00", co2: 2.7, oxygen: 20.9, humidity: 44 },
] as const;

const scenarioTrend = [
  ...nominalTrend.slice(0, -1),
  { time: "10:00", co2: 5.2, oxygen: 20.7, humidity: 47 },
];

export function HabitatMonitor() {
  const [scenarioActive, setScenarioActive] = useState(false);
  const [completedChecks, setCompletedChecks] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(CHECKLIST_KEY);
      if (stored) setCompletedChecks(JSON.parse(stored) as string[]);
    } catch {
      setCompletedChecks([]);
    }
  }, []);

  const trendData = useMemo(() => scenarioActive ? scenarioTrend : nominalTrend, [scenarioActive]);

  const metrics = [
    { id: "oxygen", label: "Cabin oxygen", value: scenarioActive ? "20.7" : "20.9", unit: "%", target: "Configured target 20.5–21.5%", icon: <Wind size={18} />, tone: "stable" },
    { id: "co2", label: "CO₂ partial pressure", value: scenarioActive ? "5.2" : "2.7", unit: "mmHg", target: "NASA nominal 1-hour average ≤3 mmHg", icon: <Activity size={18} />, tone: scenarioActive ? "alert" : "stable" },
    { id: "pressure", label: "Cabin pressure", value: "14.7", unit: "psia", target: "Configured Earth-normal mission mode", icon: <Gauge size={18} />, tone: "stable" },
    { id: "temperature", label: "Temperature", value: "22.4", unit: "°C", target: "Configured comfort band 21–24 °C", icon: <Thermometer size={18} />, tone: "stable" },
    { id: "humidity", label: "Relative humidity", value: scenarioActive ? "47" : "44", unit: "%", target: "Configured comfort band 35–60%", icon: <Droplets size={18} />, tone: "stable" },
    { id: "radiation", label: "Cabin radiation dose", value: scenarioActive ? "0.22" : "0.18", unit: "mSv/day", target: "Mission target < 0.5 mSv/day · GCR/SPE monitor", icon: <Radiation size={18} />, tone: "stable" },
    { id: "contaminants", label: "Trace contaminants", value: "Nominal", unit: "SMAC screen", target: "No simulated exceedances detected", icon: <ShieldCheck size={18} />, tone: "stable" },
  ] as const;

  const systems = [
    { title: "Air revitalization", detail: scenarioActive ? "Localized ventilation review" : "CO₂ removal and trace filtration", status: scenarioActive ? "Inspect" : "Nominal", tone: scenarioActive ? "observe" : "stable", icon: <Fan size={18} /> },
    { title: "Oxygen generation", detail: "Electrolysis assembly online", status: "Nominal", tone: "stable", icon: <Wind size={18} /> },
    { title: "Water recovery", detail: "Purity sensor passed · simulated 90% recovery", status: "Nominal", tone: "stable", icon: <Droplets size={18} /> },
    { title: "Pressure integrity", detail: "No sustained compartment leak trend", status: "Nominal", tone: "stable", icon: <Gauge size={18} /> },
  ] as const;

  function toggleCheck(id: string) {
    const next = completedChecks.includes(id) ? completedChecks.filter((check) => check !== id) : [...completedChecks, id];
    setCompletedChecks(next);
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify(next));
  }

  return (
    <main className="habitat-page">
      <header className="habitat-topbar">
        <Link href="/dashboard"><ArrowLeft size={17} /> Health dashboard</Link>
        <div className="habitat-mission"><Radio size={15} /><span>ARES III</span><b>MISSION DAY 142</b></div>
        <span className="habitat-offline"><i /> LOCAL TELEMETRY DEMO</span>
      </header>

      <section className="habitat-heading">
        <div><p>HABITAT ENVIRONMENT & CREW SAFETY</p><h1>Cabin systems overview</h1><span>Connecting environmental conditions with astronaut health and operational checks.</span></div>
        <button type="button" className={scenarioActive ? "habitat-reset-button" : "habitat-scenario-button"} onClick={() => setScenarioActive((active) => !active)}>
          {scenarioActive ? <RotateCcw size={17} /> : <Play size={17} />}
          {scenarioActive ? "Restore nominal data" : "Run CO₂ pocket scenario"}
        </button>
      </section>

      <section className="habitat-status" data-status={scenarioActive ? "observe" : "stable"}>
        <div>{scenarioActive ? <TriangleAlert size={25} /> : <ShieldCheck size={25} />}</div>
        <span><small>{scenarioActive ? "SIMULATED ENVIRONMENT ALERT" : "CURRENT HABITAT STATUS"}</small><h2>{scenarioActive ? "Investigate localized CO₂ accumulation" : "Cabin environment within configured targets"}</h2><p>{scenarioActive ? "A local sensor is above the nominal one-hour CO₂ reference. Verify airflow, relocate if appropriate, repeat the reading, and follow mission procedures." : "Atmosphere, pressure integrity, water recovery, and life-support subsystems show no combined warning signals."}</p></span>
        <b>{scenarioActive ? "OBSERVE" : "NOMINAL"}</b>
      </section>

      <section className="habitat-metric-grid" aria-label="Cabin environmental readings">
        {metrics.map((metric) => <article key={metric.id} data-tone={metric.tone}><div className="habitat-metric-label"><span>{metric.icon}{metric.label}</span><em>{metric.tone === "alert" ? "REVIEW" : "LIVE DEMO"}</em></div><div className="habitat-metric-value"><strong>{metric.value}</strong><small>{metric.unit}</small></div><p>{metric.target}</p></article>)}
      </section>

      <section className="habitat-content-grid">
        <article className="habitat-chart-card">
          <div className="habitat-section-heading"><div><p>12-HOUR ATMOSPHERE TREND</p><h2>CO₂, oxygen, and humidity</h2></div><div className="habitat-legend"><span className="co2">CO₂ mmHg</span><span className="oxygen">O₂ %</span><span className="humidity">Humidity %</span></div></div>
          <div className="habitat-chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 12, right: 10, left: -22, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,.07)" strokeDasharray="3 5" />
                <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: "#71869b", fontSize: 10 }} />
                <YAxis yAxisId="left" domain={[0, 6]} axisLine={false} tickLine={false} tick={{ fill: "#71869b", fontSize: 9 }} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 60]} axisLine={false} tickLine={false} tick={{ fill: "#71869b", fontSize: 9 }} />
                <Tooltip contentStyle={{ color: "#eaf4ff", borderRadius: 11, border: "1px solid rgba(255,255,255,.12)", background: "#091423" }} />
                <ReferenceLine yAxisId="left" y={3} stroke="#f1bd63" strokeDasharray="5 5" label={{ value: "NASA nominal CO₂ reference", fill: "#9b8a69", fontSize: 8, position: "insideTopRight" }} />
                <Line yAxisId="left" type="monotone" dataKey="co2" stroke="#f1bd63" strokeWidth={2.5} dot={{ r: 3, fill: "#091423", strokeWidth: 2 }} />
                <Line yAxisId="right" type="monotone" dataKey="oxygen" stroke="#76f7c4" strokeWidth={2} dot={false} />
                <Line yAxisId="right" type="monotone" dataKey="humidity" stroke="#79b6ff" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="habitat-correlation-card" data-status={scenarioActive ? "observe" : "stable"}>
          <div className="habitat-section-heading"><div><p>CREW–ENVIRONMENT CORRELATION</p><h2>Health context</h2></div><HeartPulse size={20} /></div>
          <div className="habitat-correlation-list">
            <div><span>Respiration rate</span><b>{scenarioActive ? "19" : "15"} breaths/min</b></div>
            <div><span>Blood oxygen</span><b>{scenarioActive ? "96" : "98"}%</b></div>
            <div><span>Pulse</span><b>{scenarioActive ? "78" : "64"} bpm</b></div>
            <div><span>Reported symptoms</span><b>{scenarioActive ? "Prompt crew check-in" : "None"}</b></div>
          </div>
          <p>{scenarioActive ? "Environmental and physiological changes are shown together to support investigation; they do not establish causation or diagnosis." : "Current crew readings do not show a corresponding physiological shift. Continue scheduled monitoring."}</p>
        </article>
      </section>

      <section className="habitat-lower-grid">
        <article className="eclss-card">
          <div className="habitat-section-heading"><div><p>ECLSS SUBSYSTEMS</p><h2>Life-support status</h2></div></div>
          <div className="eclss-grid">{systems.map((system) => <div key={system.title} data-tone={system.tone}><span>{system.icon}</span><div><b>{system.title}</b><small>{system.detail}</small></div><em>{system.status}</em></div>)}</div>
        </article>

        <article className="habitat-checklist-card">
          <div className="habitat-section-heading"><div><p>MISSION DAY CHECKS</p><h2>Environment schedule</h2></div><span>{completedChecks.length}/{routineChecks.length}</span></div>
          <div className="habitat-checklist">{routineChecks.map((check) => { const complete = completedChecks.includes(check.id); return <button type="button" key={check.id} onClick={() => toggleCheck(check.id)} data-complete={complete}><span>{complete ? <CheckCircle2 size={18} /> : check.time}</span><div><b>{check.title}</b><small>{check.detail}</small></div></button>; })}</div>
        </article>
      </section>

      <section className="habitat-source-note"><div><ShieldCheck size={18} /><span><b>Prototype boundaries</b><small>All values are simulated. This interface does not control ECLSS hardware, replace certified alarms, or define mission-specific exposure limits.</small></span></div><a href="https://www.nasa.gov/reference/environmental-control-and-life-support-systems-eclss/" target="_blank" rel="noreferrer">NASA ECLSS overview <ExternalLink size={14} /></a></section>
    </main>
  );
}
