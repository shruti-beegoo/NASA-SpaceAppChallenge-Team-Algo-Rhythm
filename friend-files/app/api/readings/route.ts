import {
  createReading,
  listReadings,
  resetReadings,
} from "@/lib/readings-store";
import type {
  BloodPressureReadingInput,
  ReadingContext,
} from "@/lib/health";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const contexts = new Set<ReadingContext>([
  "Morning rest",
  "Before exercise",
  "After exercise",
  "Evening rest",
]);

function json(data: unknown, init?: ResponseInit): Response {
  const headers = new Headers(init?.headers);
  headers.set("Cache-Control", "no-store");
  return Response.json(data, { ...init, headers });
}

function isIntegerInRange(value: unknown, minimum: number, maximum: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= minimum && value <= maximum;
}

function validateReading(value: unknown): BloodPressureReadingInput | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;

  if (
    !isIntegerInRange(candidate.systolic, 70, 220) ||
    !isIntegerInRange(candidate.diastolic, 40, 140) ||
    !isIntegerInRange(candidate.pulse, 30, 220) ||
    typeof candidate.context !== "string" ||
    !contexts.has(candidate.context as ReadingContext) ||
    typeof candidate.dizziness !== "boolean"
  ) {
    return null;
  }

  return {
    systolic: candidate.systolic,
    diastolic: candidate.diastolic,
    pulse: candidate.pulse,
    context: candidate.context as ReadingContext,
    dizziness: candidate.dizziness,
  };
}

export async function GET(): Promise<Response> {
  try {
    return json({ readings: await listReadings() });
  } catch {
    return json({ error: "Unable to load health readings." }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    if (!request.headers.get("content-type")?.includes("application/json")) {
      return json({ error: "Content-Type must be application/json." }, { status: 415 });
    }

    const rawBody = await request.text();
    if (rawBody.length > 10_000) {
      return json({ error: "Request body is too large." }, { status: 413 });
    }

    const input = validateReading(JSON.parse(rawBody));
    if (!input) {
      return json({ error: "Invalid blood-pressure reading." }, { status: 400 });
    }

    return json({ reading: await createReading(input) }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return json({ error: "Request body must contain valid JSON." }, { status: 400 });
    }
    return json({ error: "Unable to save the health reading." }, { status: 500 });
  }
}

export async function DELETE(): Promise<Response> {
  try {
    return json({ readings: await resetReadings() });
  } catch {
    return json({ error: "Unable to reset health readings." }, { status: 500 });
  }
}
