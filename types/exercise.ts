export type ExerciseCategory = "resistance" | "aerobic" | "mobility";
export type ExerciseIntensity = "Low" | "Moderate" | "High";
export type ComplianceStatus = "pending" | "partial" | "compliant" | "missed";

export interface ExerciseItem {
  id: string;
  title: string;
  shortDescription: string;
  category: ExerciseCategory;
  durationMinutes: number;
  intensity: ExerciseIntensity;
  spacecraftEquipment: string[];
  prescribed: boolean;
  contraindicationNote?: string;
}

export interface CompletedExercise {
  exerciseId: string;
  durationMinutes: number;
  completedAt: string;
}

export interface DailyLog {
  date: string;
  completedExercises: CompletedExercise[];
  totalMinutes: number;
  resistanceCompleted: boolean;
  aerobicCompleted: boolean;
  complianceStatus: ComplianceStatus;
  loggedAt: string;
}

export interface ExerciseSettings {
  dailyTargetMinutes: number;
  minimumSelections: number;
  reminderWindows: string[];
  reminderEnabled: boolean;
}

export interface ReminderState {
  lastShownAt?: string;
  snoozedUntil?: string;
  dismissedForDate?: string;
}

export interface ExerciseTrackerState {
  version: 1;
  settings: ExerciseSettings;
  logs: DailyLog[];
  reminder: ReminderState;
}
