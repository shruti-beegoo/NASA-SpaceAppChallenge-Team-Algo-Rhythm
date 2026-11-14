"use client";

import Link from "next/link";
import {
  Activity,
  AlarmClock,
  ArrowLeft,
  Bike,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock3,
  Dumbbell,
  Flame,
  Gauge,
  History,
  Minus,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  TimerReset,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORY_LABELS, EXERCISE_BY_ID, EXERCISES } from "@/lib/exercise-data";
import {
  calculateDailyLog,
  calculateStreak,
  clearExerciseData,
  defaultExerciseState,
  getTodayLog,
  loadExerciseState,
  missionDateKey,
  saveExerciseState,
  upsertDailyLog,
  withSettings,
} from "@/lib/exercise-storage";
import type {
  ComplianceStatus,
  ExerciseCategory,
  ExerciseSettings,
  ExerciseTrackerState,
} from "@/types/exercise";

const statusStyles: Record<ComplianceStatus, { label: string; classes: string }> = {
  pending: {
    label: "Pending mandate",
    classes: "border-amber-400/30 bg-amber-400/10 text-amber-300",
  },
  partial: {
    label: "Partial coverage",
    classes: "border-cyan-400/30 bg-cyan-400/10 text-cyan-300",
  },
  compliant: {
    label: "Compliant",
    classes: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  },
  missed: {
    label: "Missed",
    classes: "border-rose-500/30 bg-rose-500/10 text-rose-400",
  },
};

const categoryIcons = {
  resistance: Dumbbell,
  aerobic: Bike,
  mobility: Activity,
} as const;

function formatLogDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00.000Z`));
}

function reminderWindowIsDue(windows: string[], now = new Date()) {
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  return windows.some((window) => {
    const [hour, minute] = window.split(":").map(Number);
    if (!Number.isFinite(hour) || !Number.isFinite(minute)) return false;
    const scheduledMinutes = hour * 60 + minute;
    return minutesNow >= scheduledMinutes && minutesNow <= scheduledMinutes + 30;
  });
}

export default function ExerciseMandateTracker() {
  const selectorRef = useRef<HTMLElement>(null);
  const [tracker, setTracker] = useState<ExerciseTrackerState>(defaultExerciseState());
  const [hydrated, setHydrated] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [actualMinutes, setActualMinutes] = useState<Record<string, number>>({});
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsDraft, setSettingsDraft] = useState<ExerciseSettings>(tracker.settings);
  const [allowAdditionalSession, setAllowAdditionalSession] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const [liveMessage, setLiveMessage] = useState("");
  const [modalError, setModalError] = useState("");
  const todayKey = missionDateKey();
  const todayLog = getTodayLog(tracker, todayKey);

  useEffect(() => {
    const loaded = loadExerciseState();
    setTracker(loaded);
    setSettingsDraft(loaded.settings);
    setHydrated(true);

    const today = getTodayLog(loaded);
    const snoozed = loaded.reminder.snoozedUntil
      ? new Date(loaded.reminder.snoozedUntil).getTime() > Date.now()
      : false;
    const dismissed = loaded.reminder.dismissedForDate === missionDateKey();
    if (
      loaded.settings.reminderEnabled &&
      today.complianceStatus !== "compliant" &&
      !snoozed &&
      !dismissed &&
      reminderWindowIsDue(loaded.settings.reminderWindows)
    ) {
      setShowReminder(true);
    }
  }, []);

  useEffect(() => {
    function closeModal(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setLogModalOpen(false);
      setSettingsOpen(false);
    }
    window.addEventListener("keydown", closeModal);
    return () => window.removeEventListener("keydown", closeModal);
  }, []);

  const selectedExercises = useMemo(
    () => selectedIds.map((id) => EXERCISE_BY_ID.get(id)).filter((item) => item !== undefined),
    [selectedIds],
  );
  const plannedMinutes = selectedExercises.reduce((sum, exercise) => sum + exercise.durationMinutes, 0);
  const selectedResistance = selectedExercises.some((exercise) => exercise.category === "resistance");
  const selectedAerobic = selectedExercises.some((exercise) => exercise.category === "aerobic");
  const target = tracker.settings.dailyTargetMinutes;
  const remainingMinutes = Math.max(0, target - todayLog.totalMinutes);
  const progress = Math.min(100, Math.round((todayLog.totalMinutes / target) * 100));
  const streak = calculateStreak(tracker.logs);
  const historyLogs = [...tracker.logs]
    .filter((log) => log.completedExercises.length > 0)
    .sort((first, second) => second.date.localeCompare(first.date))
    .slice(0, 7);
  const duplicateSelections = selectedIds.filter((id) =>
    todayLog.completedExercises.some((completed) => completed.exerciseId === id),
  );
  const suggestedExercise = !todayLog.resistanceCompleted
    ? EXERCISES.find((exercise) => exercise.category === "resistance" && exercise.prescribed)
    : !todayLog.aerobicCompleted
      ? EXERCISES.find((exercise) => exercise.category === "aerobic" && exercise.prescribed)
      : EXERCISES.find((exercise) => exercise.prescribed && exercise.durationMinutes <= remainingMinutes);

  function commit(next: ExerciseTrackerState, message?: string) {
    setTracker(next);
    const stored = saveExerciseState(next);
    if (!stored) setLiveMessage("Browser storage is unavailable; changes will last only for this session.");
    else if (message) setLiveMessage(message);
  }

  function toggleExercise(id: string) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((exerciseId) => exerciseId !== id) : [...current, id],
    );
  }

  function openLoggingModal() {
    if (selectedIds.length === 0) {
      setLiveMessage("Select at least one completed exercise before logging.");
      selectorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const defaults = Object.fromEntries(
      selectedExercises.map((exercise) => [exercise.id, exercise.durationMinutes]),
    );
    setActualMinutes(defaults);
    setAllowAdditionalSession(false);
    setModalError("");
    setLogModalOpen(true);
  }

  function confirmCompletedExercises() {
    if (duplicateSelections.length > 0 && !allowAdditionalSession) {
      setModalError("One or more activities are already logged today. Confirm that this was an additional session.");
      return;
    }

    const now = new Date().toISOString();
    const additions = selectedExercises.map((exercise) => ({
      exerciseId: exercise.id,
      durationMinutes: Math.max(1, Math.min(240, actualMinutes[exercise.id] ?? exercise.durationMinutes)),
      completedAt: now,
    }));
    const updatedLog = calculateDailyLog(
      todayKey,
      [...todayLog.completedExercises, ...additions],
      tracker.settings,
    );
    const next = upsertDailyLog(tracker, updatedLog);
    commit(
      next,
      updatedLog.complianceStatus === "compliant"
        ? "Daily countermeasure mandate complete. Resistance and aerobic coverage confirmed."
        : `${additions.length} exercise session${additions.length === 1 ? "" : "s"} logged.`,
    );
    setSelectedIds([]);
    setActualMinutes({});
    setLogModalOpen(false);
    setShowReminder(false);
  }

  function undoLatestLog() {
    if (todayLog.completedExercises.length === 0) return;
    const updated = calculateDailyLog(
      todayKey,
      todayLog.completedExercises.slice(0, -1),
      tracker.settings,
    );
    commit(upsertDailyLog(tracker, updated), "Latest exercise entry removed.");
  }

  function saveSettings() {
    const cleanSettings: ExerciseSettings = {
      ...settingsDraft,
      dailyTargetMinutes: Math.max(30, Math.min(300, settingsDraft.dailyTargetMinutes)),
      minimumSelections: Math.max(1, Math.min(6, settingsDraft.minimumSelections)),
      reminderWindows: settingsDraft.reminderWindows.filter(Boolean).slice(0, 3),
    };
    const next = withSettings(tracker, cleanSettings);
    commit(next, "Exercise reminder settings saved.");
    setSettingsOpen(false);
  }

  function updateReminder(reminder: ExerciseTrackerState["reminder"], message: string) {
    const next = { ...tracker, reminder };
    commit(next, message);
    setShowReminder(false);
  }

  function resetDemo() {
    clearExerciseData();
    const reset = defaultExerciseState();
    setTracker(reset);
    setSettingsDraft(reset.settings);
    setSelectedIds([]);
    setShowReminder(false);
    setLiveMessage("Exercise demo data reset.");
  }

  const categories: ExerciseCategory[] = ["resistance", "aerobic", "mobility"];

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_10%_0%,rgba(16,185,129,0.09),transparent_26%),radial-gradient(circle_at_92%_20%,rgba(14,165,233,0.07),transparent_24%)]" />

      <header className="relative z-10 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3 px-4 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="grid h-10 w-10 place-items-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 transition hover:text-white" aria-label="Back to dashboard">
              <ArrowLeft size={18} />
            </Link>
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] text-emerald-400">ARES III · COUNTERMEASURES</p>
              <p className="mt-1 text-sm font-semibold text-white">Orbital Exercise Compliance</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setShowReminder(true)} className="hidden min-h-10 items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 text-[10px] font-bold text-slate-300 transition hover:border-slate-700 sm:flex">
              <AlarmClock size={15} className="text-amber-400" /> Simulate reminder
            </button>
            <button type="button" onClick={() => setSettingsOpen(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 transition hover:text-white" aria-label="Exercise settings">
              <Settings2 size={17} />
            </button>
          </div>
        </div>
      </header>

      {showReminder && todayLog.complianceStatus !== "compliant" && (
        <section aria-live="assertive" className="relative z-20 border-b border-amber-400/20 bg-amber-400/10 px-4 py-4 backdrop-blur-xl sm:px-7">
          <div className="mx-auto flex max-w-[1444px] flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-400/15 text-amber-300"><AlarmClock size={19} /></span>
              <div>
                <p className="text-xs font-bold text-amber-200">Scheduled countermeasure window</p>
                <p className="mt-1 text-xs leading-5 text-amber-100/70">
                  {todayLog.totalMinutes} of {target} minutes logged · {remainingMinutes} remaining. {suggestedExercise ? `Suggested next: ${suggestedExercise.title}.` : "Complete the remaining prescribed coverage."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { setShowReminder(false); selectorRef.current?.scrollIntoView({ behavior: "smooth" }); }} className="rounded-lg bg-amber-300 px-3 py-2 text-[10px] font-bold text-slate-950">Start workout</button>
              <button type="button" onClick={() => updateReminder({ ...tracker.reminder, snoozedUntil: new Date(Date.now() + 10 * 60_000).toISOString(), lastShownAt: new Date().toISOString() }, "Reminder snoozed for 10 minutes.")} className="rounded-lg border border-amber-300/20 px-3 py-2 text-[10px] font-bold text-amber-100">Snooze 10 min</button>
              <button type="button" onClick={() => updateReminder({ ...tracker.reminder, dismissedForDate: todayKey, lastShownAt: new Date().toISOString() }, "Reminder dismissed for today.")} className="rounded-lg px-3 py-2 text-[10px] font-bold text-amber-100/70">Dismiss today</button>
            </div>
          </div>
        </section>
      )}

      <div className="relative z-10 mx-auto max-w-[1500px] px-4 py-7 sm:px-7 lg:py-10">
        <section className="mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-cyan-400">DAILY PHYSICAL COUNTERMEASURES</p>
            <h1 className="mt-3 max-w-4xl text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl">Exercise mandate &amp; compliance</h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">Resistance and aerobic coverage · Demo target: {target} minutes</p>
          </div>
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-5 text-amber-100/80 lg:max-w-md">Schedule, intensity, and equipment settings are demo data. The mission medical and exercise team controls the approved prescription.</div>
        </section>

        <div aria-live="polite" className="sr-only">{liveMessage}</div>
        {liveMessage && <div className="mb-5 flex items-center gap-2 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-3 text-xs text-cyan-100"><CircleAlert size={15} className="text-cyan-400" />{liveMessage}<button type="button" onClick={() => setLiveMessage("")} className="ml-auto text-cyan-300" aria-label="Dismiss message"><X size={15}/></button></div>}

        <section className={`mb-5 grid gap-4 rounded-2xl border p-5 shadow-2xl backdrop-blur sm:grid-cols-[auto_1fr] sm:p-6 ${todayLog.complianceStatus === "compliant" ? "border-emerald-400/30 bg-emerald-400/[0.07] shadow-emerald-950/30" : "border-slate-800 bg-slate-900/65 shadow-black/20"}`}>
          <div className="relative grid h-32 w-32 place-items-center self-center rounded-full" style={{ background: `conic-gradient(${todayLog.complianceStatus === "compliant" ? "#34d399" : "#22d3ee"} ${progress}%, rgba(51,65,85,.7) ${progress}% 100%)` }}>
            <div className="grid h-[106px] w-[106px] place-items-center rounded-full bg-slate-950 text-center">
              {todayLog.complianceStatus === "compliant" ? <CheckCircle2 className="text-emerald-400" size={25}/> : <span className="text-3xl font-semibold text-white">{progress}%</span>}
              <span className="-mt-4 text-[9px] font-bold tracking-wider text-slate-500">TODAY</span>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <span className={`inline-flex rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] ${statusStyles[todayLog.complianceStatus].classes}`}>{statusStyles[todayLog.complianceStatus].label.toUpperCase()}</span>
              <div className="mt-4 flex items-end gap-2"><strong className="text-4xl font-semibold text-white">{todayLog.totalMinutes}</strong><span className="pb-1 text-sm text-slate-500">/ {target} minutes</span></div>
              <p className="mt-2 text-xs text-slate-400">{remainingMinutes > 0 ? `${remainingMinutes} minutes remain in today's configured block.` : "Time target reached; required category coverage is checked separately."}</p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <CoverageChip label="Resistance" complete={todayLog.resistanceCompleted} />
              <CoverageChip label="Aerobic" complete={todayLog.aerobicCompleted} />
              <div className="min-w-24 rounded-xl border border-slate-800 bg-slate-950/55 p-3 text-center"><Flame className="mx-auto text-orange-400" size={16}/><b className="mt-2 block text-sm text-white">{streak}</b><span className="text-[8px] font-bold tracking-wider text-slate-500">DAY STREAK</span></div>
            </div>
          </div>
        </section>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(310px,.65fr)]">
          <section ref={selectorRef} className="scroll-mt-5 rounded-2xl border border-slate-800 bg-slate-900/65 p-4 shadow-2xl shadow-black/20 backdrop-blur sm:p-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div><p className="text-[10px] font-bold tracking-[0.16em] text-emerald-400">TODAY&apos;S PRESCRIBED ROUTINE</p><h2 className="mt-1 text-xl font-semibold text-white">Choose the shift block</h2></div>
              <button type="button" onClick={() => setShowReminder(true)} className="inline-flex items-center gap-2 text-[10px] font-bold text-amber-300 sm:hidden"><AlarmClock size={14}/> Simulate reminder</button>
            </div>
            <div className="mt-4 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-3 text-xs leading-5 text-cyan-100/80">Select at least {tracker.settings.minimumSelections}–3 prescribed activities, including resistance and aerobic coverage. Final compliance depends on logged time and required category coverage.</div>

            <div className="mt-6 space-y-7">
              {categories.map((category) => {
                const CategoryIcon = categoryIcons[category];
                const items = EXERCISES.filter((exercise) => exercise.category === category);
                return <div key={category}>
                  <div className="mb-3 flex items-center gap-2"><CategoryIcon size={16} className={category === "resistance" ? "text-violet-400" : category === "aerobic" ? "text-cyan-400" : "text-emerald-400"}/><h3 className="text-xs font-bold tracking-[0.12em] text-slate-300">{CATEGORY_LABELS[category].toUpperCase()}</h3><span className="text-[9px] text-slate-600">{items.length} options</span></div>
                  <div className="grid gap-3 md:grid-cols-2">
                    {items.map((exercise) => {
                      const selected = selectedIds.includes(exercise.id);
                      const logged = todayLog.completedExercises.some((entry) => entry.exerciseId === exercise.id);
                      return <label key={exercise.id} className={`group cursor-pointer rounded-xl border p-4 transition ${selected ? "border-cyan-400/45 bg-cyan-400/[0.07]" : "border-slate-800 bg-slate-950/45 hover:border-slate-700"}`}>
                        <div className="flex items-start gap-3">
                          <input type="checkbox" checked={selected} onChange={() => toggleExercise(exercise.id)} className="mt-1 h-4 w-4 accent-cyan-400"/>
                          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-white">{exercise.title}</b>{exercise.prescribed && <span className="rounded-full bg-emerald-400/10 px-2 py-1 text-[8px] font-bold tracking-wider text-emerald-400">PRESCRIBED</span>}{logged && <span className="rounded-full bg-violet-400/10 px-2 py-1 text-[8px] font-bold tracking-wider text-violet-400">LOGGED</span>}</div><p className="mt-2 text-[11px] leading-5 text-slate-500">{exercise.shortDescription}</p><div className="mt-3 flex flex-wrap gap-2 text-[9px] font-semibold text-slate-400"><span className="rounded-md bg-slate-800 px-2 py-1">{exercise.durationMinutes} min</span><span className="rounded-md bg-slate-800 px-2 py-1">{exercise.intensity}</span><span className="rounded-md bg-slate-800 px-2 py-1">{exercise.spacecraftEquipment.join(" · ")}</span></div></div>
                        </div>
                      </label>;
                    })}
                  </div>
                </div>;
              })}
            </div>

            <div className="sticky bottom-3 mt-7 rounded-2xl border border-slate-700 bg-slate-900/95 p-4 shadow-2xl backdrop-blur-xl">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="grid grid-cols-3 gap-4 text-center sm:text-left"><div><span className="text-[9px] font-bold text-slate-500">SELECTED</span><b className="block text-lg text-white">{selectedIds.length}</b></div><div><span className="text-[9px] font-bold text-slate-500">PLANNED</span><b className="block text-lg text-white">{plannedMinutes}m</b></div><div><span className="text-[9px] font-bold text-slate-500">COVERAGE</span><b className={`block text-sm ${selectedResistance && selectedAerobic ? "text-emerald-400" : "text-amber-400"}`}>{selectedResistance && selectedAerobic ? "Ready" : "Incomplete"}</b></div></div>
                <button type="button" onClick={openLoggingModal} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 text-xs font-bold text-slate-950 transition hover:bg-emerald-300"><Save size={16}/> Log completed exercises</button>
              </div>
            </div>
          </section>

          <aside className="space-y-5">
            <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 backdrop-blur">
              <div className="flex items-center justify-between"><div><p className="text-[10px] font-bold tracking-[0.15em] text-slate-500">TODAY&apos;S LOG</p><h2 className="mt-1 text-lg font-semibold text-white">Completed sessions</h2></div><History className="text-cyan-400" size={19}/></div>
              <div className="mt-4 space-y-2">
                {todayLog.completedExercises.length === 0 ? <p className="rounded-xl border border-dashed border-slate-800 p-5 text-center text-xs text-slate-600">No completed exercise logged today.</p> : todayLog.completedExercises.map((entry, index) => { const exercise = EXERCISE_BY_ID.get(entry.exerciseId); return <div key={`${entry.completedAt}-${index}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/45 p-3"><div><b className="text-xs text-white">{exercise?.title ?? "Exercise session"}</b><p className="mt-1 text-[9px] text-slate-500">{exercise ? CATEGORY_LABELS[exercise.category] : "Session"}</p></div><span className="text-xs font-bold text-cyan-400">{entry.durationMinutes} min</span></div>; })}
              </div>
              <button type="button" onClick={undoLatestLog} disabled={todayLog.completedExercises.length === 0} className="mt-3 inline-flex items-center gap-2 text-[10px] font-bold text-slate-500 transition hover:text-white disabled:cursor-not-allowed disabled:opacity-30"><RotateCcw size={13}/> Undo latest log</button>
            </section>

            <section className="rounded-2xl border border-slate-800 bg-slate-900/65 p-5 backdrop-blur">
              <div className="flex items-center justify-between"><div><p className="text-[10px] font-bold tracking-[0.15em] text-slate-500">RECENT HISTORY</p><h2 className="mt-1 text-lg font-semibold text-white">Seven-day record</h2></div><CalendarDays className="text-violet-400" size={19}/></div>
              <div className="mt-4 space-y-2">
                {historyLogs.length === 0 ? <p className="rounded-xl border border-dashed border-slate-800 p-5 text-center text-xs leading-5 text-slate-600">Complete a session to begin the local history.</p> : historyLogs.map((log) => <div key={log.date} className="grid grid-cols-[1fr_auto] gap-3 rounded-xl border border-slate-800 bg-slate-950/45 p-3"><div><b className="text-xs text-white">{formatLogDate(log.date)}</b><div className="mt-2 flex gap-2 text-[8px] font-bold"><span className={log.resistanceCompleted ? "text-emerald-400" : "text-slate-600"}>RES</span><span className={log.aerobicCompleted ? "text-emerald-400" : "text-slate-600"}>AERO</span></div></div><div className="text-right"><b className="text-sm text-white">{log.totalMinutes}m</b><span className={`mt-1 block text-[8px] font-bold ${statusStyles[log.complianceStatus].classes.split(" ").at(-1)}`}>{statusStyles[log.complianceStatus].label.toUpperCase()}</span></div></div>)}
              </div>
            </section>

            <div className="flex justify-between gap-3"><button type="button" onClick={resetDemo} className="text-[10px] font-bold text-slate-600 hover:text-rose-400">Reset demo data</button><Link href="/dashboard" className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-white">Health overview <ChevronRight size={13}/></Link></div>
          </aside>
        </div>
      </div>

      {logModalOpen && <Modal title="Confirm completed exercises" onClose={() => setLogModalOpen(false)}>
        <p className="text-xs leading-5 text-slate-400">Adjust actual completed time. Selection alone never counts as completion.</p>
        <div className="mt-4 space-y-3">{selectedExercises.map((exercise) => <div key={exercise.id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/55 p-3"><div><b className="text-xs text-white">{exercise.title}</b><p className="mt-1 text-[9px] text-slate-500">Planned {exercise.durationMinutes} minutes</p></div><div className="flex items-center gap-2"><button type="button" onClick={() => setActualMinutes((current) => ({ ...current, [exercise.id]: Math.max(1, (current[exercise.id] ?? exercise.durationMinutes) - 5) }))} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-700 text-slate-400"><Minus size={13}/></button><input aria-label={`${exercise.title} completed minutes`} type="number" min="1" max="240" value={actualMinutes[exercise.id] ?? exercise.durationMinutes} onChange={(event) => setActualMinutes((current) => ({ ...current, [exercise.id]: Number(event.target.value) }))} className="h-8 w-14 rounded-lg border border-slate-700 bg-slate-900 text-center text-xs text-white outline-none"/><button type="button" onClick={() => setActualMinutes((current) => ({ ...current, [exercise.id]: Math.min(240, (current[exercise.id] ?? exercise.durationMinutes) + 5) }))} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-700 text-slate-400"><Plus size={13}/></button></div></div>)}</div>
        {duplicateSelections.length > 0 && <label className="mt-4 flex cursor-pointer gap-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3"><input type="checkbox" checked={allowAdditionalSession} onChange={(event) => setAllowAdditionalSession(event.target.checked)} className="mt-0.5 accent-amber-400"/><span><b className="block text-xs text-amber-200">Additional session confirmation</b><small className="mt-1 block text-[10px] leading-4 text-amber-100/60">At least one selected activity is already logged today. Confirm this is a separate completed session.</small></span></label>}
        {modalError && <p className="mt-3 text-xs text-rose-400">{modalError}</p>}
        <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setLogModalOpen(false)} className="rounded-xl px-4 py-2 text-xs font-bold text-slate-400">Cancel</button><button type="button" onClick={confirmCompletedExercises} className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950">Confirm completion</button></div>
      </Modal>}

      {settingsOpen && <Modal title="Countermeasure settings" onClose={() => setSettingsOpen(false)}>
        <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-[10px] leading-4 text-amber-100/70">Changing this demo target does not override an official mission prescription.</div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2"><SettingNumber label="Daily target minutes" value={settingsDraft.dailyTargetMinutes} min={30} max={300} onChange={(value) => setSettingsDraft((current) => ({ ...current, dailyTargetMinutes: value }))}/><SettingNumber label="Recommended selections" value={settingsDraft.minimumSelections} min={1} max={6} onChange={(value) => setSettingsDraft((current) => ({ ...current, minimumSelections: value }))}/></div>
        <label className="mt-4 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/55 p-3"><span><b className="block text-xs text-white">Smart reminders</b><small className="mt-1 block text-[9px] text-slate-500">Shown only while the app is open.</small></span><input type="checkbox" checked={settingsDraft.reminderEnabled} onChange={(event) => setSettingsDraft((current) => ({ ...current, reminderEnabled: event.target.checked }))} className="h-4 w-4 accent-emerald-400"/></label>
        <div className="mt-4"><p className="mb-2 text-[10px] font-bold tracking-wider text-slate-500">REMINDER WINDOWS</p><div className="grid grid-cols-2 gap-3">{[0,1].map((index) => <input key={index} aria-label={`Reminder window ${index + 1}`} type="time" value={settingsDraft.reminderWindows[index] ?? ""} onChange={(event) => { const windows = [...settingsDraft.reminderWindows]; windows[index] = event.target.value; setSettingsDraft((current) => ({ ...current, reminderWindows: windows })); }} className="rounded-xl border border-slate-800 bg-slate-950 p-3 text-xs text-white outline-none focus:border-emerald-400/50"/>)}</div></div>
        <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setSettingsOpen(false)} className="rounded-xl px-4 py-2 text-xs font-bold text-slate-400">Cancel</button><button type="button" onClick={saveSettings} className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-slate-950"><Save size={14}/> Save settings</button></div>
      </Modal>}

      {!hydrated && <div className="fixed inset-0 z-[120] grid place-items-center bg-slate-950"><Gauge className="animate-pulse text-cyan-400" size={28}/></div>}
    </main>
  );
}

function CoverageChip({ label, complete }: { label: string; complete: boolean }) {
  return <div className={`min-w-24 rounded-xl border p-3 text-center ${complete ? "border-emerald-400/20 bg-emerald-400/5" : "border-slate-800 bg-slate-950/55"}`}>{complete ? <ShieldCheck className="mx-auto text-emerald-400" size={16}/> : <Clock3 className="mx-auto text-amber-400" size={16}/>}<b className={`mt-2 block text-[9px] tracking-wider ${complete ? "text-emerald-300" : "text-slate-400"}`}>{label.toUpperCase()}</b><span className="mt-1 block text-[8px] text-slate-600">{complete ? "COMPLETE" : "REQUIRED"}</span></div>;
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="fixed inset-0 z-[110] grid place-items-center p-4" role="dialog" aria-modal="true" aria-label={title}><button type="button" onClick={onClose} className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" aria-label={`Close ${title}`}/><section className="relative max-h-[90svh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl sm:p-6"><div className="flex items-center justify-between gap-4"><h2 className="text-lg font-semibold text-white">{title}</h2><button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full border border-slate-700 text-slate-400" aria-label="Close"><X size={16}/></button></div><div className="mt-5">{children}</div></section></div>;
}

function SettingNumber({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return <label><span className="mb-2 block text-[10px] font-bold tracking-wider text-slate-500">{label.toUpperCase()}</span><input type="number" value={value} min={min} max={max} onChange={(event) => onChange(Number(event.target.value))} className="w-full rounded-xl border border-slate-800 bg-slate-950 p-3 text-sm text-white outline-none focus:border-emerald-400/50"/></label>;
}
