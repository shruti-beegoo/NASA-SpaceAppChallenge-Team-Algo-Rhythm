import Dexie, { type EntityTable } from "dexie";
import type { BloodPressureReading } from "./health";

class HealthDatabase extends Dexie {
  readings!: EntityTable<BloodPressureReading, "id">;

  constructor() {
    super("astrapulse-health");
    this.version(1).stores({ readings: "++id, recordedAt, context" });
  }
}

export const db = new HealthDatabase();
