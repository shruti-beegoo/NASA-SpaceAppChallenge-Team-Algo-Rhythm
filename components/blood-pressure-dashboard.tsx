"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Bell,
  Biohazard,
  Bone,
  Brain,
  ChevronRight,
  CircleUserRound,
  Droplets,
  Dumbbell,
  Dna,
  Eye,
  ExternalLink,
  FlaskConical,
  PawPrint,
  Gauge,
  HeartPulse,
  LayoutDashboard,
  Moon,
  Plus,
  Radiation,
  Radio,
  RotateCcw,
  Save,
  ScanFace,
  Settings,
  ShieldCheck,
  ShieldPlus,
  Thermometer,
  Waves,
  Wind,
  UsersRound,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { db } from "@/lib/db";
import { MissionCalendar } from "@/components/mission-calendar";
import { CrewConnectPanel } from "@/components/CrewConnectPanel";
import { CompanionPeek } from "@/components/wellness/CompanionPeek";
import { VitalArt, artTheme } from "@/components/VitalArt";
import { useLocale } from "@/components/LocaleProvider";
import {
  assessReading,
  BASELINE,
  deserializeReading,
  type BloodPressureReading,
  type BloodPressureReadingWire,
  type ReadingContext,
  seedReadings,
  statusCopy,
} from "@/lib/health";

const contexts: ReadingContext[] = ["Morning rest", "Before exercise", "After exercise", "Evening rest"];

const additionalVitals = [
  {
    id: "hrv",
    label: "Heart rate variability",
    abbreviation: "HRV",
    value: "54",
    unit: "ms SDNN",
    referenceRange: "20–150 ms",
    category: "Cardiovascular",
    significance: "Sensitive marker for physical stress, sympathetic activity, and autonomic fatigue.",
  },
  {
    id: "spo2",
    label: "Blood oxygen saturation",
    abbreviation: "SpO₂",
    value: "98",
    unit: "%",
    referenceRange: "95–100%",
    category: "Respiratory & gas exchange",
    significance: "Helps detect hypoxia during cabin pressure changes or environmental-system issues.",
  },
  {
    id: "respiration",
    label: "Respiration rate",
    abbreviation: "RR",
    value: "15",
    unit: "breaths/min",
    referenceRange: "12–20 breaths/min",
    category: "Respiratory & gas exchange",
    significance: "Provides context for respiratory compensation, exertion, panic, or CO₂ buildup.",
  },
  {
    id: "etco2",
    label: "End-tidal carbon dioxide",
    abbreviation: "EtCO₂",
    value: "40",
    unit: "mmHg",
    referenceRange: "35–45 mmHg",
    category: "Respiratory & gas exchange",
    significance: "Supports detection of hypercapnia risk from localized CO₂ pockets in microgravity.",
  },
  {
    id: "temperature",
    label: "Core body temperature",
    abbreviation: "CBT",
    value: "37.0",
    unit: "°C",
    referenceRange: "36.5–37.5 °C",
    category: "Metabolic & thermal",
    significance: "Tracks thermal strain because core temperature may rise faster during exercise in microgravity.",
  },
  {
    id: "hydration",
    label: "Hydration & electrolytes",
    abbreviation: "Osmolality",
    value: "286",
    unit: "mOsm/kg",
    referenceRange: "275–295 mOsm/kg",
    category: "Metabolic & thermal",
    significance: "Provides context for fluid shifts, reduced thirst sensation, hypovolemia, and kidney-stone risk.",
  },
  {
    id: "glucose",
    label: "Blood glucose / lactate",
    abbreviation: "Fasting glucose",
    value: "86",
    unit: "mg/dL",
    referenceRange: "70–99 mg/dL fasting",
    category: "Metabolic & thermal",
    significance: "Supports evaluation of metabolic exertion, insulin sensitivity changes, and task-related fatigue.",
  },
  {
    id: "radiation",
    label: "Cumulative radiation dose",
    abbreviation: "Daily dose",
    value: "0.34",
    unit: "mSv/day",
    referenceRange: "< 0.5 mSv/day prototype target",
    category: "Space-hazard specific",
    significance: "Tracks exposure from galactic cosmic rays, solar energetic particles, and trapped radiation.",
  },
  {
    id: "iop",
    label: "Intraocular pressure",
    abbreviation: "IOP",
    value: "16",
    unit: "mmHg",
    referenceRange: "10–21 mmHg",
    category: "Space-hazard specific",
    significance: "Adds ocular context for headward fluid shifts and Spaceflight-Associated Neuro-ocular Syndrome.",
  },
  {
    id: "bmd",
    label: "Bone mineral density",
    abbreviation: "BMD baseline",
    value: "−0.3",
    unit: "T-score",
    referenceRange: "0 to −1.0 baseline T-score",
    category: "Space-hazard specific",
    significance: "Tracks microgravity-related bone loss and the resulting long-term fracture risk.",
  },
  {
    id: "muscle",
    label: "Muscle mass / sarcopenia index",
    abbreviation: "Baseline change",
    value: "−0.8",
    unit: "%",
    referenceRange: "Baseline mass ±2%",
    category: "Space-hazard specific",
    significance: "Monitors lower-extremity muscle atrophy caused by reduced gravitational loading.",
  },
  {
    id: "sleep",
    label: "Sleep architecture & efficiency",
    abbreviation: "Actigraphy",
    value: "87",
    unit: "% efficiency",
    referenceRange: "> 85% efficiency · 7–8 hours",
    category: "Neuro & behavioral",
    significance: "Uses actigraphy to track sleep disruption and circadian misalignment during orbital operations.",
  },
  {
    id: "pvt",
    label: "Cognitive alertness",
    abbreviation: "PVT reaction time",
    value: "238",
    unit: "ms",
    referenceRange: "< 250 ms prototype target",
    category: "Neuro & behavioral",
    significance: "A brief vigilance test helps identify fatigue-related operational risk before critical tasks.",
  },
  {
    id: "eda",
    label: "Electrodermal activity",
    abbreviation: "EDA / GSR",
    value: "6.8",
    unit: "µS",
    referenceRange: "1–20 µS",
    category: "Neuro & behavioral",
    significance: "Provides a sympathetic-arousal signal that can support psychological stress trend monitoring.",
  },
] as const;

const immuneMarkers = [
  {
    id: "igm",
    label: "IgM repertoire similarity",
    value: "92%",
    comparison: "of personal preflight profile",
    status: "Individual trend",
    tone: "observe",
    detail: "Tracks changes in antibody-repertoire diversity and binding-site composition over the mission.",
  },
  {
    id: "tcell",
    label: "T-cell functional response",
    value: "88%",
    comparison: "of personal baseline",
    status: "Review trend",
    tone: "observe",
    detail: "Monitors adaptive immune response because reduced T-cell function has been observed during spaceflight.",
  },
  {
    id: "cytokine",
    label: "Cytokine activity panel",
    value: "+12%",
    comparison: "from personal baseline",
    status: "Monitor",
    tone: "stable",
    detail: "Trends inflammatory and immunoregulatory signaling; interpretation requires a multi-marker panel.",
  },
  {
    id: "virus",
    label: "Latent-virus screening",
    value: "Not detected",
    comparison: "EBV · VZV · HSV-1 sample panel",
    status: "Clear",
    tone: "clear",
    detail: "Saliva or blood PCR can flag viral reactivation associated with altered immune function and stress.",
  },
] as const;

function VitalIcon({ id }: { id: (typeof additionalVitals)[number]["id"] }) {
  if (id === "hrv") return <Waves size={18} />;
  if (id === "spo2" || id === "respiration" || id === "etco2") return <Wind size={18} />;
  if (id === "temperature") return <Thermometer size={18} />;
  if (id === "hydration") return <Droplets size={18} />;
  if (id === "radiation") return <Radiation size={18} />;
  if (id === "iop") return <Eye size={18} />;
  if (id === "bmd") return <Bone size={18} />;
  if (id === "muscle") return <Dumbbell size={18} />;
  if (id === "sleep") return <Moon size={18} />;
  if (id === "pvt") return <Brain size={18} />;
  return <Activity size={18} />;
}

function ImmuneIcon({ id }: { id: (typeof immuneMarkers)[number]["id"] }) {
  if (id === "igm") return <Dna size={19} />;
  if (id === "tcell") return <ShieldPlus size={19} />;
  if (id === "cytokine") return <FlaskConical size={19} />;
  return <Biohazard size={19} />;
}

function formatDay(value: Date) {
  return new Intl.DateTimeFormat("en", { weekday: "short" }).format(value);
}

export function BloodPressureDashboard() {
  const { locale, copy: localeCopy } = useLocale();
  const [readings, setReadings] = useState<BloodPressureReading[]>(seedReadings);
  const [syncState, setSyncState] = useState<"checking" | "synced" | "offline">("checking");
  const [panelOpen, setPanelOpen] = useState(false);
  const [utilityPanel, setUtilityPanel] = useState<"notifications" | "crew" | "settings" | null>(null);
  const [crewCommsOpen, setCrewCommsOpen] = useState(false);
  const [notificationsReviewed, setNotificationsReviewed] = useState(false);
  const [missionCalendarOpen, setMissionCalendarOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    systolic: 118,
    diastolic: 76,
    pulse: 64,
    context: "Morning rest" as ReadingContext,
    dizziness: false,
  });
  const localizedVitals = additionalVitals.map((vital) => ({ ...vital, ...localeCopy.vitals[vital.id] }));
  const localizedImmuneMarkers = immuneMarkers.map((marker) => ({ ...marker, ...localeCopy.immune[marker.id] }));

  useEffect(() => {
    async function loadReadings() {
      try {
        const response = await fetch("/api/readings", { cache: "no-store" });
        if (!response.ok) throw new Error("Reading API unavailable");
        const payload = (await response.json()) as { readings: BloodPressureReadingWire[] };
        const serverReadings = payload.readings.map(deserializeReading);

        setReadings(serverReadings);
        setSyncState("synced");

        await db.transaction("rw", db.readings, async () => {
          await db.readings.clear();
          await db.readings.bulkAdd(serverReadings);
        });
      } catch {
        const stored = await db.readings.orderBy("recordedAt").toArray();
        if (stored.length > 0) setReadings(stored);
        setSyncState("offline");
      }
    }
    void loadReadings();

    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        void navigator.serviceWorker
          .register("/sw.js", { updateViaCache: "none" })
          .then((registration) => registration.update());
      } else {
        // A previously installed production worker can otherwise serve stale
        // Next.js chunks while developing on the same localhost origin.
        void navigator.serviceWorker
          .getRegistrations()
          .then((registrations) =>
            Promise.all(registrations.map((registration) => registration.unregister())),
          );

        if ("caches" in window) {
          void caches
            .keys()
            .then((keys) =>
              Promise.all(
                keys
                  .filter((key) => key.startsWith("astrapulse-"))
                  .map((key) => caches.delete(key)),
              ),
            );
        }
      }
    }
  }, []);

  const latest = readings.at(-1) ?? seedReadings.at(-1)!;
  const status = assessReading(latest);
  const copy = statusCopy[status];
  const chartData = useMemo(
    () =>
      readings.slice(-7).map((reading) => ({
        day: formatDay(new Date(reading.recordedAt)),
        systolic: reading.systolic,
        diastolic: reading.diastolic,
      })),
    [readings],
  );

  async function saveReading(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const localReading: BloodPressureReading = { ...form, recordedAt: new Date() };
    let reading = localReading;

    try {
      const response = await fetch("/api/readings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error("Reading API unavailable");
      const payload = (await response.json()) as { reading: BloodPressureReadingWire };
      reading = deserializeReading(payload.reading);
      setSyncState("synced");
    } catch {
      const id = await db.readings.add(localReading);
      reading = { ...localReading, id };
      setSyncState("offline");
    }

    if (reading.id !== undefined) await db.readings.put(reading);
    const next = [...readings, reading].sort(
      (left, right) => left.recordedAt.getTime() - right.recordedAt.getTime(),
    );
    setReadings(next);
    setSaved(true);
    window.setTimeout(() => {
      setSaved(false);
      setPanelOpen(false);
    }, 900);
  }

  async function resetDemo() {
    try {
      const response = await fetch("/api/readings", { method: "DELETE" });
      if (!response.ok) throw new Error("Reading API unavailable");
      const payload = (await response.json()) as { readings: BloodPressureReadingWire[] };
      const serverReadings = payload.readings.map(deserializeReading);
      setReadings(serverReadings);
      setSyncState("synced");
      await db.transaction("rw", db.readings, async () => {
        await db.readings.clear();
        await db.readings.bulkAdd(serverReadings);
      });
    } catch {
      await db.readings.clear();
      setReadings(seedReadings);
      setSyncState("offline");
    }
    setForm({ systolic: 118, diastolic: 76, pulse: 64, context: "Morning rest", dizziness: false });
  }

  function scrollToSection(sectionId: string) {
    setPanelOpen(false);
    setUtilityPanel(null);
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openUtilityPanel(panel: "notifications" | "crew" | "settings") {
    setPanelOpen(false);
    setUtilityPanel(panel);
  }

  async function testServerConnection() {
    setSyncState("checking");
    try {
      const response = await fetch("/api/readings", { cache: "no-store" });
      setSyncState(response.ok ? "synced" : "offline");
    } catch {
      setSyncState("offline");
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <nav>
          <button type="button" className="nav-button active" aria-label={localeCopy.dashboard.overview} onClick={() => scrollToSection("dashboard-overview")}><span>{localeCopy.dashboard.overview}</span></button>
          <button type="button" className="nav-button" aria-label={localeCopy.dashboard.measurements} onClick={() => scrollToSection("measurements")}><span>{localeCopy.dashboard.measurements}</span></button>
          <Link className="nav-button" href="/dashboard/skin" aria-label="Skin monitoring"><span>Skin monitoring</span></Link>
          <Link className="nav-button" href="/dashboard/exercise" aria-label="Exercise compliance"><span>Exercise</span></Link>
          <Link className="nav-button" href="/dashboard/environment" aria-label="Habitat environment monitoring"><span>Habitat</span></Link>
          <Link className="nav-button" href="/dashboard/forecast" aria-label="Health trajectory forecast"><span>Forecast</span></Link>
          <Link className="nav-button" href="/dashboard/location" aria-label="Interplanetary location"><span>Location</span></Link>
          <Link className="nav-button" href="/dashboard/wellness" aria-label="Orbital Reset wellness game"><span>Wellness</span></Link>
          <Link className="nav-button" href="/dashboard/companion" aria-label="Wellness companion pet"><span>Companion</span></Link>
          <Link className="nav-button" href="/dashboard/innerstellar" aria-label="Innerstellar calm observatory"><span>Innerstellar</span></Link>
          <button type="button" className="nav-button" aria-label="Trends" onClick={() => scrollToSection("health-trends")}><span>Trends</span></button>
          <button type="button" className="nav-button" aria-label="Crew" onClick={() => openUtilityPanel("crew")}><span>Crew</span></button>
        </nav>
        <button type="button" className="nav-button settings-button" aria-label={localeCopy.dashboard.settings} onClick={() => openUtilityPanel("settings")}><span>{localeCopy.dashboard.settings}</span></button>
      </aside>

      <main key={locale} className="main-content" id="dashboard-overview">
        <header className="topbar">
          <div className="topbar-left">
            <button className="mission-id" type="button" onClick={() => setMissionCalendarOpen(true)} aria-label="Open mission calendar">
              <Radio size={15} /><span>ARES III</span><b>MISSION DAY 142</b>
            </button>
            <Link className="mission-home-button" href="/" aria-label="Return to homepage">
              <span aria-hidden="true">✦</span>
              <b>Home</b>
            </Link>
          </div>
          <div className="topbar-actions">
            <span className="offline-pill" data-sync={syncState} aria-live="polite">
              <span /> {syncState === "synced" ? localeCopy.dashboard.serverSynced : syncState === "offline" ? localeCopy.dashboard.offlineMode : localeCopy.dashboard.connecting}
            </span>
            <button type="button" className="icon-button" aria-label={localeCopy.dashboard.notifications} onClick={() => openUtilityPanel("notifications")}><Bell size={18} />{!notificationsReviewed && <i />}</button>
            <button type="button" className="icon-button crew-comms-trigger" aria-label="Open crew communications" onClick={() => setCrewCommsOpen(true)}><UsersRound size={18} /><i /></button>
            <Link className="profile profile-link" href="/dashboard/profile" aria-label="Open Maya Khan's crew profile"><div className="avatar">MK</div><span><b>Maya Khan</b><small>Flight Engineer</small></span></Link>
          </div>
        </header>

        <section className="page-heading">
          <div><h1>{localeCopy.dashboard.greeting}</h1><p>{localeCopy.dashboard.readingsReady}</p></div>
          <div className="page-heading-actions">
            <button className="primary-button" onClick={() => setPanelOpen(true)}><Plus size={18} /> {localeCopy.dashboard.record}</button>
            <nav className="dashboard-quick-nav" aria-label="Jump to health section">
              <button type="button" onClick={() => scrollToSection("cardiovascular-indicators")}>Cardiovascular</button>
              <button type="button" onClick={() => scrollToSection("respiratory-indicators")}>Respiratory &amp; gas exchange</button>
              <button type="button" onClick={() => scrollToSection("metabolic-indicators")}>Metabolic &amp; thermal</button>
              <button type="button" onClick={() => scrollToSection("space-hazard-indicators")}>Space-hazard specific</button>
              <button type="button" onClick={() => scrollToSection("neuro-behavioral-indicators")}>Neuro &amp; behavioral</button>
              <button type="button" onClick={() => scrollToSection("immune-monitoring")}>Immune monitoring</button>
            </nav>
          </div>
        </section>

        <section className="status-banner" data-status={status}>
          <div className="status-icon"><ShieldCheck size={24} /></div>
          <div><p>{localeCopy.dashboard.currentStatus}</p><h2>{localeCopy.dashboard.withinRange}</h2><span>{localeCopy.dashboard.assessmentIntro}</span></div>
          <button className="text-button" onClick={() => setPanelOpen(true)}>{localeCopy.dashboard.review} <ChevronRight size={16} /></button>
        </section>

        <section className="metric-grid" id="measurements">
          <article className="metric-card primary-metric cx-card" id="blood-pressure-card" data-art={artTheme("bp")}>
            <div className="card-banner" aria-hidden="true"><VitalArt id="bp" /></div>
            <div className="card-label"><span><Gauge size={17} /> {localeCopy.dashboard.bloodPressure}</span><em>{localeCopy.dashboard.resting}</em></div>
            <div className="reading-value"><strong>{latest.systolic}</strong><span>/</span><strong>{latest.diastolic}</strong><small>mmHg</small></div>
            <div className="baseline-row"><span>{localeCopy.dashboard.personalBaseline}</span><b>{BASELINE.systolic}/{BASELINE.diastolic} mmHg</b></div>
          </article>
          <article className="metric-card cx-card" id="pulse-card" data-art={artTheme("pulse")}>
            <div className="card-banner" aria-hidden="true"><VitalArt id="pulse" /></div>
            <div className="card-label"><span><HeartPulse size={17} /> {localeCopy.dashboard.pulse}</span></div>
            <div className="reading-value compact"><strong>{latest.pulse}</strong><small>bpm</small></div>
            <div className="baseline-row"><span>{localeCopy.dashboard.baseline}</span><b>{BASELINE.pulse} bpm</b></div>
          </article>
          <article className="metric-card cx-card" id="symptoms-card" data-art={artTheme("symptoms")}>
            <div className="card-banner" aria-hidden="true"><VitalArt id="symptoms" /></div>
            <div className="card-label"><span><CircleUserRound size={17} /> {localeCopy.dashboard.symptoms}</span></div>
            <div className="symptom-state"><span className={latest.dizziness ? "warning-dot" : "clear-dot"} />{latest.dizziness ? "Dizziness recorded" : localeCopy.dashboard.noneReported}</div>
            <div className="baseline-row"><span>{localeCopy.dashboard.lastCheckIn}</span><b>{localeCopy.dashboard.justNow}</b></div>
          </article>
        </section>

        <section className="vitals-section" id="health-indicators" aria-labelledby="additional-vitals-title">
          <div className="vitals-section-heading">
            <div>
              <p className="eyebrow">{localeCopy.dashboard.expanded}</p>
              <h2 id="additional-vitals-title">{localeCopy.dashboard.additional}</h2>
              <p>{localeCopy.dashboard.additionalDescription}</p>
            </div>
            <span className="simulation-pill">{localeCopy.dashboard.simulated}</span>
          </div>

          <div className="additional-vitals-grid">
            {localizedVitals.map((vital) => (
              <article
                className="vital-card cx-card"
                data-art={artTheme(vital.id)}
                key={vital.id}
                id={vital.id === "hrv" ? "cardiovascular-indicators" : vital.id === "spo2" ? "respiratory-indicators" : vital.id === "temperature" ? "metabolic-indicators" : vital.id === "radiation" ? "space-hazard-indicators" : vital.id === "sleep" ? "neuro-behavioral-indicators" : undefined}
              >
                <div className="card-banner" aria-hidden="true"><VitalArt id={vital.id} /></div>
                <div className="vital-card-topline">
                  <span className="vital-icon" aria-hidden="true">
                    <VitalIcon id={vital.id} />
                  </span>
                  <span>{vital.category}</span>
                  <em>{localeCopy.dashboard.inRange}</em>
                </div>
                <div className="vital-name-row">
                  <div>
                    <h3>{vital.label}</h3>
                    <span>{vital.abbreviation}</span>
                  </div>
                  <div className="vital-reading"><strong>{vital.value}</strong><small>{vital.unit}</small></div>
                </div>
                <div className="vital-reference"><span>{localeCopy.dashboard.reference}</span><b>{vital.referenceRange}</b></div>
                <p>{vital.significance}</p>
              </article>
            ))}
          </div>

          <p className="vitals-disclaimer">{localeCopy.dashboard.expandedDisclaimer} {localeCopy.dashboard.assessmentIntro}</p>
        </section>

        <section className="immune-section" id="immune-monitoring" aria-labelledby="immune-section-title">
          <div className="immune-section-heading">
            <div>
              <p className="eyebrow">{localeCopy.dashboard.expanded}</p>
              <h2 id="immune-section-title">{localeCopy.dashboard.additional}</h2>
              <p>Long-duration spaceflight can alter immune-cell function, cytokine signaling, antibody repertoires, and latent-virus activity. Trends are compared with the astronaut’s own preflight baseline.</p>
            </div>
            <span className="immune-research-badge"><Dna size={15} /> NASA HRP INFORMED</span>
          </div>

          <div className="immune-status-banner">
            <div className="immune-status-icon"><ShieldPlus size={23} /></div>
            <div>
              <span>{localeCopy.dashboard.latest}</span>
              <h3>{localeCopy.dashboard.condition}</h3>
              <p>{localeCopy.dashboard.compared}</p>
            </div>
            <b>MISSION DAY 142</b>
          </div>

          <div className="immune-marker-grid">
            {localizedImmuneMarkers.map((marker) => (
              <article className="immune-marker-card cx-card" key={marker.id} data-tone={marker.tone} data-art={artTheme(marker.id)}>
                <div className="card-banner" aria-hidden="true"><VitalArt id={marker.id} /></div>
                <div className="immune-marker-topline">
                  <span><ImmuneIcon id={marker.id} /></span>
                  <em>{marker.status}</em>
                </div>
                <h3>{marker.label}</h3>
                <div className="immune-marker-reading"><strong>{marker.value}</strong><span>{marker.comparison}</span></div>
                {marker.id !== "virus" && <div className="immune-trend-track"><i style={{ width: marker.id === "igm" ? "92%" : marker.id === "tcell" ? "88%" : "62%" }} /></div>}
                <p>{marker.detail}</p>
              </article>
            ))}
          </div>

          <div className="immune-evidence-note">
            <div><FlaskConical size={18} /><span><b>Research interpretation</b><small>The NASA IgM dataset followed five cosmonauts; two showed significant in-flight repertoire changes. This prototype therefore models personal trends—not a guaranteed time-dependent loss of immunity.</small></span></div>
            <a href="https://data.nasa.gov/dataset/plasticity-of-the-human-igm-repertoire-in-response-to-a-long-term-spaceflight" target="_blank" rel="noreferrer">View NASA dataset <ExternalLink size={14} /></a>
          </div>

          <p className="vitals-disclaimer">{localeCopy.dashboard.expandedDisclaimer} {localeCopy.dashboard.assessmentIntro}</p>
        </section>

        <section className="content-grid" id="health-trends">
          <article className="chart-card">
            <div className="section-header"><div><p className="eyebrow">7-DAY TREND</p><h3>Blood pressure</h3></div><div className="legend"><span className="sys">Systolic</span><span className="dia">Diastolic</span></div></div>
            <div className="chart-wrap" aria-label="Seven-day blood pressure chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 12, right: 8, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="sysFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#76f7c4" stopOpacity={0.28}/><stop offset="100%" stopColor="#76f7c4" stopOpacity={0}/></linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} stroke="#dce7e2" strokeDasharray="3 5" />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#72817b", fontSize: 12 }} />
                  <YAxis domain={[60, 135]} axisLine={false} tickLine={false} tick={{ fill: "#72817b", fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #d8e4df", boxShadow: "0 12px 30px rgba(18, 47, 39, .12)" }} />
                  <ReferenceLine y={BASELINE.systolic} stroke="#2d8c70" strokeDasharray="4 4" opacity={0.55} />
                  <Area type="monotone" dataKey="systolic" stroke="#147d61" strokeWidth={2.5} fill="url(#sysFill)" dot={{ r: 3, fill: "#fff", strokeWidth: 2 }} />
                  <Area type="monotone" dataKey="diastolic" stroke="#f1a763" strokeWidth={2.2} fill="transparent" dot={{ r: 3, fill: "#fff", strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </article>

          <article className="context-card">
            <div className="section-header"><div><p className="eyebrow">LATEST ASSESSMENT</p><h3>Reading context</h3></div></div>
            <div className="context-list">
              <div><span>Condition</span><b>{latest.context}</b></div>
              <div><span>Compared with baseline</span><b>{latest.systolic - BASELINE.systolic >= 0 ? "+" : ""}{latest.systolic - BASELINE.systolic} / {latest.diastolic - BASELINE.diastolic >= 0 ? "+" : ""}{latest.diastolic - BASELINE.diastolic} mmHg</b></div>
              <div><span>Device source</span><b>Manual entry</b></div>
              <div><span>Data stored</span><b className="safe-text">Locally on device</b></div>
            </div>
            <button className="secondary-button" onClick={resetDemo}><RotateCcw size={16} /> Reset demo data</button>
          </article>
        </section>

        <p className="medical-note">Prototype decision-support interface — not for clinical use. Alert logic and actions require validation by the team’s medical lead and official mission procedures.</p>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <button type="button" className="active" onClick={() => scrollToSection("dashboard-overview")}><LayoutDashboard size={19}/><span>Overview</span></button>
        <Link href="/dashboard/environment"><Wind size={19}/><span>Habitat</span></Link>
        <button onClick={() => setPanelOpen(true)} className="mobile-add"><Plus size={22}/></button>
        <Link href="/dashboard/skin"><ScanFace size={19}/><span>Skin</span></Link>
        <Link href="/dashboard/exercise"><Dumbbell size={19}/><span>Exercise</span></Link>
        <Link href="/dashboard/companion"><PawPrint size={19}/><span>Buddy</span></Link>
      </nav>

      {panelOpen && <button className="panel-scrim" aria-label="Close panel" onClick={() => setPanelOpen(false)} />}
      <aside className={`reading-panel ${panelOpen ? "open" : ""}`} aria-hidden={!panelOpen}>
        <div className="panel-header"><div><p className="eyebrow">NEW ASSESSMENT</p><h2>Record blood pressure</h2></div><button className="icon-button" onClick={() => setPanelOpen(false)} aria-label="Close"><X size={20}/></button></div>
        <p className="panel-intro">Sit quietly, support your arm, and record the measurement context. Follow the validated device instructions.</p>
        <form onSubmit={saveReading}>
          <div className="paired-inputs">
            <label><span>Systolic</span><div><input type="number" min="70" max="220" value={form.systolic} onChange={(event) => setForm({ ...form, systolic: Number(event.target.value) })} required/><small>mmHg</small></div></label>
            <label><span>Diastolic</span><div><input type="number" min="40" max="140" value={form.diastolic} onChange={(event) => setForm({ ...form, diastolic: Number(event.target.value) })} required/><small>mmHg</small></div></label>
          </div>
          <label className="field"><span>Pulse</span><div><input type="number" min="30" max="220" value={form.pulse} onChange={(event) => setForm({ ...form, pulse: Number(event.target.value) })} required/><small>bpm</small></div></label>
          <label className="field"><span>Measurement context</span><select value={form.context} onChange={(event) => setForm({ ...form, context: event.target.value as ReadingContext })}>{contexts.map((context) => <option key={context}>{context}</option>)}</select></label>
          <label className="check-row"><span><b>Dizziness or light-headedness</b><small>Include symptoms when evaluating the reading.</small></span><input type="checkbox" checked={form.dizziness} onChange={(event) => setForm({ ...form, dizziness: event.target.checked })}/></label>
          <div className="preview-status"><span>Preview status</span><b data-preview={assessReading({ ...form, recordedAt: new Date() })}>{statusCopy[assessReading({ ...form, recordedAt: new Date() })].label}</b></div>
          <button className="primary-button submit-button" type="submit"><Save size={18}/>{saved ? (syncState === "synced" ? "Saved to server" : "Saved offline") : "Save assessment"}</button>
        </form>
        <p className="prototype-rule">Prototype thresholds are configurable and must be reviewed by the medical lead before presentation.</p>
      </aside>
      <MissionCalendar open={missionCalendarOpen} onClose={() => setMissionCalendarOpen(false)} />
      <CrewConnectPanel open={crewCommsOpen} onClose={() => setCrewCommsOpen(false)} />
      <CompanionPeek />

      {utilityPanel && <button className="panel-scrim" aria-label="Close information panel" onClick={() => setUtilityPanel(null)} />}
      <aside className={`reading-panel utility-panel ${utilityPanel ? "open" : ""}`} aria-hidden={!utilityPanel}>
        <div className="panel-header">
          <div>
            <p className="eyebrow">MISSION CONTROL</p>
            <h2>{utilityPanel === "notifications" ? "Notifications" : utilityPanel === "crew" ? "Crew status" : "System settings"}</h2>
          </div>
          <button type="button" className="icon-button" onClick={() => setUtilityPanel(null)} aria-label="Close"><X size={20}/></button>
        </div>

        {utilityPanel === "notifications" && (
          <div className="utility-list">
            <article><span><Dumbbell size={18}/></span><div><b>Exercise block due at 14:00</b><p>120-minute countermeasure target remains pending.</p></div></article>
            <article><span><Droplets size={18}/></span><div><b>Hydration check</b><p>Log fluid intake before the next activity block.</p></div></article>
            <article><span><ShieldCheck size={18}/></span><div><b>Health readings synchronized</b><p>The latest cardiovascular record is available to the onboard server.</p></div></article>
            <button type="button" className="secondary-button utility-action" onClick={() => setNotificationsReviewed(true)} disabled={notificationsReviewed}>
              <ShieldCheck size={16}/> {notificationsReviewed ? "All reviewed" : "Mark all as reviewed"}
            </button>
          </div>
        )}

        {utilityPanel === "crew" && (
          <div className="utility-list crew-list">
            <article><span className="crew-avatar">MK</span><div><b>Maya Khan</b><p>Flight Engineer · Health status stable</p></div><em>ON DUTY</em></article>
            <article><span className="crew-avatar">JR</span><div><b>Jonah Reed</b><p>Mission Commander · EVA preparation</p></div><em>ACTIVE</em></article>
            <article><span className="crew-avatar">AL</span><div><b>Amara Liu</b><p>Science Officer · Lab shift</p></div><em>ACTIVE</em></article>
          </div>
        )}

        {utilityPanel === "settings" && (
          <div className="utility-list settings-list">
            <article><span><Radio size={18}/></span><div><b>Readings API</b><p>Current connection: {syncState === "synced" ? "Server synchronized" : syncState === "offline" ? "Offline fallback" : "Checking"}.</p></div></article>
            <button type="button" className="secondary-button utility-action" onClick={testServerConnection}><Radio size={16}/> Test server connection</button>
            <button type="button" className="secondary-button utility-action" onClick={async () => { await resetDemo(); setUtilityPanel(null); }}><RotateCcw size={16}/> Reset demonstration readings</button>
          </div>
        )}
      </aside>
    </div>
  );
}
