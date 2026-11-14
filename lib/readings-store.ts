import "server-only";

import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  seedReadings,
  serializeReading,
  type BloodPressureReadingInput,
  type BloodPressureReadingWire,
} from "@/lib/health";

const dataDirectory = path.join(process.cwd(), ".data");
const dataFile = path.join(dataDirectory, "blood-pressure-readings.json");
const temporaryFile = `${dataFile}.tmp`;

let operationQueue: Promise<void> = Promise.resolve();

function initialReadings(): BloodPressureReadingWire[] {
  return seedReadings.map((reading, index) =>
    serializeReading({ ...reading, id: index + 1 }),
  );
}

async function ensureStore(): Promise<void> {
  await mkdir(dataDirectory, { recursive: true });

  try {
    await readFile(dataFile, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    await writeFile(dataFile, JSON.stringify(initialReadings(), null, 2), "utf8");
  }
}

async function readUnsafe(): Promise<BloodPressureReadingWire[]> {
  await ensureStore();
  const contents = await readFile(dataFile, "utf8");
  const parsed: unknown = JSON.parse(contents);
  if (!Array.isArray(parsed)) throw new Error("Invalid readings store");
  return parsed as BloodPressureReadingWire[];
}

async function writeUnsafe(readings: BloodPressureReadingWire[]): Promise<void> {
  await writeFile(temporaryFile, JSON.stringify(readings, null, 2), "utf8");
  await rename(temporaryFile, dataFile);
}

function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const result = operationQueue.then(operation, operation);
  operationQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export function listReadings(): Promise<BloodPressureReadingWire[]> {
  return enqueue(() => readUnsafe());
}

export function createReading(input: BloodPressureReadingInput): Promise<BloodPressureReadingWire> {
  return enqueue(async () => {
    const readings = await readUnsafe();
    const nextId = readings.reduce((highest, reading) => Math.max(highest, reading.id ?? 0), 0) + 1;
    const reading: BloodPressureReadingWire = {
      ...input,
      id: nextId,
      recordedAt: new Date().toISOString(),
    };
    readings.push(reading);
    await writeUnsafe(readings);
    return reading;
  });
}

export function resetReadings(): Promise<BloodPressureReadingWire[]> {
  return enqueue(async () => {
    await ensureStore();
    const readings = initialReadings();
    await writeUnsafe(readings);
    return readings;
  });
}
