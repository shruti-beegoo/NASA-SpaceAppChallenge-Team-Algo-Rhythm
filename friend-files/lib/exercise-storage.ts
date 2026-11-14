import { EXERCISE_BY_ID } from "@/lib/exercise-data";
import type {
  CompletedExercise,
  ComplianceStatus,
  DailyLog,
  ExerciseSettings,
  ExerciseTrackerState,
  ReminderState,
} from "@/types/exercise";

export const EXERCISE_STORAGE_KEY = "astrapulse:exercise-tracker:v1";

export const DEFAULT_EXERCISE_SETTINGS: ExerciseSettings = {
  dailyTargetMinutes: 120,
  minimumSelections: 2,
  reminderWindows: ["09:00", "16:00"],
  reminderEnabled: true,
};

export function missionDateKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function emptyDailyLog(date = missionDateKey(), settings = DEFAULT_EXERCISE_SETTINGS): DailyLog {
  return calculateDailyLog(date, [], settings);
}

export function calculateCompliance(
  totalMinutes: number,
  resistanceCompleted: boolean,
  aerobicCompleted: boolean,
  targetMinutes: number,
  date: string,
): ComplianceStatus {
  if (totalMinutes >= targetMinutes && resistanceCompleted && aerobicCompleted) return "compliant";
  if (totalMinutes > 0) return "partial";
  if (date < missionDateKey()) return "missed";
  return "pending";
}

export function calculateDailyLog(
  date: string,
  completedExercises: CompletedExercise[],
  settings: ExerciseSettings,
): DailyLog {
  const totalMinutes = completedExercises.reduce((sum, item) => sum + item.durationMinutes, 0);
  const resistanceCompleted = completedExercises.some(
    (item) => EXERCISE_BY_ID.get(item.exerciseId)?.category === "resistance",
  );
  const aerobicCompleted = completedExercises.some(
    (item) => EXERCISE_BY_ID.get(item.exerciseId)?.category === "aerobic",
  );

  return {
    date,
    completedExercises,
    totalMinutes,
    resistanceCompleted,
    aerobicCompleted,
    complianceStatus: calculateCompliance(
      totalMinutes,
      resistanceCompleted,
      aerobicCompleted,
      settings.dailyTargetMinutes,
      date,
    ),
    loggedAt: completedExercises.at(-1)?.completedAt ?? new Date().toISOString(),
  };
}

function isSettings(value: unknown): value is ExerciseSettings {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.dailyTargetMinutes === "number" &&
    item.dailyTargetMinutes >= 30 &&
    item.dailyTargetMinutes <= 300 &&
    typeof item.minimumSelections === "number" &&
    item.minimumSelections >= 1 &&
    item.minimumSelections <= 6 &&
    Array.isArray(item.reminderWindows) &&
    item.reminderWindows.every((time) => typeof time === "string") &&
    typeof item.reminderEnabled === "boolean"
  );
}

function isCompletedExercise(value: unknown): value is CompletedExercise {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.exerciseId === "string" &&
    typeof item.durationMinutes === "number" &&
    item.durationMinutes > 0 &&
    item.durationMinutes <= 240 &&
    typeof item.completedAt === "string"
  );
}

function isDailyLog(value: unknown): value is DailyLog {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.date === "string" &&
    Array.isArray(item.completedExercises) &&
    item.completedExercises.every(isCompletedExercise)
  );
}

function isReminder(value: unknown): value is ReminderState {
  return Boolean(value && typeof value === "object");
}

export function defaultExerciseState(): ExerciseTrackerState {
  return {
    version: 1,
    settings: DEFAULT_EXERCISE_SETTINGS,
    logs: [],
    reminder: {},
  };
}

export function loadExerciseState(): ExerciseTrackerState {
  if (typeof window === "undefined") return defaultExerciseState();
  try {
    const raw = window.localStorage.getItem(EXERCISE_STORAGE_KEY);
    if (!raw) return defaultExerciseState();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaultExerciseState();
    const state = parsed as Record<string, unknown>;
    if (state.version !== 1 || !isSettings(state.settings) || !Array.isArray(state.logs)) {
      return defaultExerciseState();
    }
    const logs = state.logs.filter(isDailyLog).map((log) =>
      calculateDailyLog(log.date, log.completedExercises, state.settings as ExerciseSettings),
    );
    return {
      version: 1,
      settings: state.settings,
      logs,
      reminder: isReminder(state.reminder) ? (state.reminder as ReminderState) : {},
    };
  } catch {
    return defaultExerciseState();
  }
}

export function saveExerciseState(state: ExerciseTrackerState) {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(EXERCISE_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function getTodayLog(state: ExerciseTrackerState, date = missionDateKey()) {
  return state.logs.find((log) => log.date === date) ?? emptyDailyLog(date, state.settings);
}

export function upsertDailyLog(state: ExerciseTrackerState, log: DailyLog): ExerciseTrackerState {
  const logs = state.logs.filter((item) => item.date !== log.date);
  logs.push(log);
  logs.sort((first, second) => first.date.localeCompare(second.date));
  return { ...state, logs };
}

export function withSettings(state: ExerciseTrackerState, settings: ExerciseSettings): ExerciseTrackerState {
  return {
    ...state,
    settings,
    logs: state.logs.map((log) => calculateDailyLog(log.date, log.completedExercises, settings)),
  };
}

export function clearExerciseData() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(EXERCISE_STORAGE_KEY);
  } catch {
    // Storage can be unavailable in privacy-restricted browser contexts.
  }
}

export function calculateStreak(logs: DailyLog[]) {
  const compliantDates = new Set(
    logs.filter((log) => log.complianceStatus === "compliant").map((log) => log.date),
  );
  let cursor = new Date(`${missionDateKey()}T00:00:00.000Z`);
  let streak = 0;
  while (compliantDates.has(missionDateKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 86_400_000);
  }
  return streak;
}
