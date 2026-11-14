export type ReadingContext = "Morning rest" | "Before exercise" | "After exercise" | "Evening rest";

export type BloodPressureReading = {
  id?: number;
  systolic: number;
  diastolic: number;
  pulse: number;
  context: ReadingContext;
  dizziness: boolean;
  recordedAt: Date;
};

export type BloodPressureReadingInput = Omit<BloodPressureReading, "id" | "recordedAt">;

export type BloodPressureReadingWire = Omit<BloodPressureReading, "recordedAt"> & {
  recordedAt: string;
};

export function serializeReading(reading: BloodPressureReading): BloodPressureReadingWire {
  return { ...reading, recordedAt: reading.recordedAt.toISOString() };
}

export function deserializeReading(reading: BloodPressureReadingWire): BloodPressureReading {
  return { ...reading, recordedAt: new Date(reading.recordedAt) };
}

export type HealthStatus = "stable" | "observe" | "action";

export const BASELINE = { systolic: 116, diastolic: 74, pulse: 62 };

export const seedReadings: BloodPressureReading[] = [
  { systolic: 114, diastolic: 73, pulse: 61, context: "Morning rest", dizziness: false, recordedAt: new Date("2026-11-04T07:30:00") },
  { systolic: 115, diastolic: 74, pulse: 63, context: "Morning rest", dizziness: false, recordedAt: new Date("2026-11-05T07:28:00") },
  { systolic: 117, diastolic: 73, pulse: 62, context: "Morning rest", dizziness: false, recordedAt: new Date("2026-11-06T07:32:00") },
  { systolic: 116, diastolic: 75, pulse: 64, context: "Morning rest", dizziness: false, recordedAt: new Date("2026-11-07T07:26:00") },
  { systolic: 118, diastolic: 74, pulse: 61, context: "Morning rest", dizziness: false, recordedAt: new Date("2026-11-08T07:35:00") },
  { systolic: 117, diastolic: 76, pulse: 63, context: "Morning rest", dizziness: false, recordedAt: new Date("2026-11-09T07:31:00") },
  { systolic: 118, diastolic: 76, pulse: 64, context: "Morning rest", dizziness: false, recordedAt: new Date("2026-11-10T07:29:00") },
];

export function assessReading(reading: BloodPressureReading): HealthStatus {
  if (reading.systolic >= 180 || reading.diastolic >= 120) return "action";

  const systolicShift = Math.abs(reading.systolic - BASELINE.systolic);
  const diastolicShift = Math.abs(reading.diastolic - BASELINE.diastolic);

  if (reading.dizziness || systolicShift >= 15 || diastolicShift >= 10) return "observe";
  return "stable";
}

export const statusCopy: Record<HealthStatus, { label: string; detail: string }> = {
  stable: {
    label: "Within personal range",
    detail: "Today’s resting reading is close to Maya’s established in-mission baseline.",
  },
  observe: {
    label: "Review this reading",
    detail: "A symptom or meaningful baseline shift was recorded. Rest, repeat, and notify the crew medical lead if it persists.",
  },
  action: {
    label: "Crew medical review",
    detail: "This prototype rule detected an urgent threshold. Follow official mission medical procedures immediately.",
  },
};
