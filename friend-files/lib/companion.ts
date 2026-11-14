import { loadExerciseState, missionDateKey } from "@/lib/exercise-storage";
import type { ExerciseTrackerState } from "@/types/exercise";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type PetSpecies = "mochi" | "nova" | "blip" | "tardy" | "bolt";

export type CrewMood = "great" | "good" | "okay" | "tired" | "anxious" | "overloaded" | "sad" | "lonely";

export type PetExpression = "joyful" | "content" | "calm" | "sleepy" | "worried" | "sad" | "lonely" | "unwell";

export type DemoScenario = "live" | "thriving" | "missed-workouts" | "low-mood";

export interface MoodCheckIn {
  at: string;
  mood: CrewMood;
}

export interface CareEvent {
  at: string;
  activity: string;
}

export interface CompanionState {
  version: 1;
  species: PetSpecies | null;
  name: string;
  moods: MoodCheckIn[];
  care: CareEvent[];
  scenario: DemoScenario;
}

export interface Suggestion {
  id: string;
  title: string;
  detail: string;
  href?: string;
  kind: "app" | "offline";
  icon: "music" | "breath" | "game" | "dumbbell" | "signal" | "sprout" | "star" | "crew" | "water" | "window" | "journal" | "moon" | "stretch" | "medical";
}

export interface CompanionReading {
  health: number;
  happiness: number;
  energy: number;
  expression: PetExpression;
  headline: string;
  speech: string;
  reasons: string[];
  suggestions: Suggestion[];
  exercise: { todayMinutes: number; target: number; missedDays: number; partialDays: number; hasData: boolean };
  latestMood: MoodCheckIn | null;
}

/* ------------------------------------------------------------------ */
/* Static catalogue                                                    */
/* ------------------------------------------------------------------ */

export const PETS: Record<PetSpecies, { label: string; kind: string; blurb: string; defaultName: string }> = {
  mochi: { label: "Mochi", kind: "Moon bunny", blurb: "Soft, gentle and a great listener.", defaultName: "Mochi" },
  nova: { label: "Nova", kind: "Star kitten", blurb: "Curious, playful, chases comets.", defaultName: "Nova" },
  blip: { label: "Blip", kind: "Baby alien", blurb: "Wobbly, cheerful, glows when happy.", defaultName: "Blip" },
  tardy: { label: "Tardy", kind: "Water bear", blurb: "Tiny, tough, survives anything with you.", defaultName: "Tardy" },
  bolt: { label: "Bolt", kind: "Pocket robot", blurb: "Loyal helper with a heart-shaped core.", defaultName: "Bolt" },
};

export const MOODS: { id: CrewMood; label: string; emoji: string; tone: "bright" | "steady" | "low" | "tense" }[] = [
  { id: "great", label: "Great", emoji: "🤩", tone: "bright" },
  { id: "good", label: "Good", emoji: "😊", tone: "bright" },
  { id: "okay", label: "Okay", emoji: "🙂", tone: "steady" },
  { id: "tired", label: "Tired", emoji: "🥱", tone: "low" },
  { id: "anxious", label: "Anxious", emoji: "😟", tone: "tense" },
  { id: "overloaded", label: "Overloaded", emoji: "🤯", tone: "tense" },
  { id: "sad", label: "Sad", emoji: "😢", tone: "low" },
  { id: "lonely", label: "Lonely", emoji: "🥺", tone: "low" },
];

const MOOD_HAPPINESS: Record<CrewMood, number> = {
  great: 96, good: 84, okay: 66, tired: 54, anxious: 40, overloaded: 38, sad: 30, lonely: 34,
};

const STORAGE_KEY = "astrapulse:companion:v1";
const ORBITAL_RESET_KEY = "astrapulse:orbital-reset:v1";
export const COMPANION_EVENT = "astrapulse:companion-change";

/* ------------------------------------------------------------------ */
/* Storage                                                             */
/* ------------------------------------------------------------------ */

export function defaultCompanionState(): CompanionState {
  return { version: 1, species: null, name: "", moods: [], care: [], scenario: "live" };
}

export function loadCompanion(): CompanionState {
  if (typeof window === "undefined") return defaultCompanionState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultCompanionState();
    const parsed = JSON.parse(raw) as Partial<CompanionState>;
    if (parsed.version !== 1) return defaultCompanionState();
    return {
      version: 1,
      species: parsed.species && parsed.species in PETS ? parsed.species : null,
      name: typeof parsed.name === "string" ? parsed.name.slice(0, 18) : "",
      moods: Array.isArray(parsed.moods) ? parsed.moods.filter((m) => m && typeof m.at === "string" && MOODS.some((x) => x.id === m.mood)).slice(0, 40) : [],
      care: Array.isArray(parsed.care) ? parsed.care.filter((c) => c && typeof c.at === "string" && typeof c.activity === "string").slice(0, 60) : [],
      scenario: parsed.scenario === "thriving" || parsed.scenario === "missed-workouts" || parsed.scenario === "low-mood" ? parsed.scenario : "live",
    };
  } catch {
    return defaultCompanionState();
  }
}

export function saveCompanion(state: CompanionState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event(COMPANION_EVENT));
  } catch {
    // Storage may be unavailable (private mode); the companion still works for this visit.
  }
}

/** Records that a wellbeing activity happened. Only the activity id and time are kept — never any content. */
export function recordCare(activity: string) {
  const state = loadCompanion();
  saveCompanion({ ...state, care: [{ at: new Date().toISOString(), activity }, ...state.care].slice(0, 60) });
}

interface OrbitalLog { completedAt: string; mood: "Calmer" | "Same" | "More tense" }

function readOrbitalLogs(): OrbitalLog[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ORBITAL_RESET_KEY);
    const parsed = raw ? (JSON.parse(raw) as OrbitalLog[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/* ------------------------------------------------------------------ */
/* Suggestions                                                         */
/* ------------------------------------------------------------------ */

const S = {
  logWorkout: { id: "log-workout", title: "Log a short countermeasure", detail: "Even 15 minutes on the treadmill or ARED helps us both feel stronger.", href: "/dashboard/exercise", kind: "app", icon: "dumbbell" },
  mobility: { id: "mobility", title: "Gentle mobility stretch", detail: "A low-intensity mobility block counts too — start small.", href: "/dashboard/exercise", kind: "app", icon: "stretch" },
  lofi: { id: "lofi", title: "Lo-fi moon mix", detail: "Soft chords, a slow beat and a little vinyl crackle.", href: "/dashboard/innerstellar?exp=moon&preset=lofi", kind: "app", icon: "music" },
  windMix: { id: "wind", title: "Quiet wind soundscape", detail: "Tune a moon to a low, steady hush.", href: "/dashboard/innerstellar?exp=moon&preset=wind", kind: "app", icon: "moon" },
  constellation: { id: "constellation", title: "Breathing constellation", detail: "Connect stars with slow breaths — a 2-minute meditation.", href: "/dashboard/innerstellar?exp=constellation", kind: "app", icon: "star" },
  orbital: { id: "orbital", title: "Orbital Reset game", detail: "Float through breathing rings. No fail state.", href: "/dashboard/wellness", kind: "app", icon: "game" },
  thought: { id: "thought", title: "Send a thought into orbit", detail: "Name what's heavy, then watch it fade. Nothing is saved.", href: "/dashboard/innerstellar?exp=thought", kind: "app", icon: "star" },
  garden: { id: "garden", title: "Tend a drifting garden", detail: "Plant a seed and just watch it grow for a bit.", href: "/dashboard/innerstellar?exp=garden", kind: "app", icon: "sprout" },
  signal: { id: "signal", title: "Listen for a signal", detail: "A short, kind transmission from a fellow (fictional) astronaut.", href: "/dashboard/innerstellar?exp=signal", kind: "app", icon: "signal" },
  crew: { id: "crew", title: "Message a crewmate", detail: "Open Crew comms from the dashboard top bar — a two-line hello counts.", href: "/dashboard", kind: "app", icon: "crew" },
  family: { id: "family", title: "Plan a private family call", detail: "Ask ground to schedule your next private family conference.", kind: "offline", icon: "crew" },
  window: { id: "window", title: "Five minutes at the window", detail: "Find Earth (or the stars) and let your eyes rest on something far away.", kind: "offline", icon: "window" },
  water: { id: "water", title: "Hydrate & snack", detail: "Low energy is often just low fuel. Drink a pouch of water.", kind: "offline", icon: "water" },
  gratitude: { id: "gratitude", title: "Write three small good things", detail: "In your paper journal — tiny things count.", kind: "offline", icon: "journal" },
  rest: { id: "rest", title: "Protect your sleep window", detail: "Dim lights 30 minutes early and stow screens if the schedule allows.", kind: "offline", icon: "moon" },
  grounding: { id: "grounding", title: "5-4-3-2-1 grounding", detail: "Name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste.", kind: "offline", icon: "breath" },
} satisfies Record<string, Suggestion>;

const MEDICAL_SUPPORT: Suggestion = {
  id: "cmo",
  title: "Talk to your crew medical officer",
  detail: "If low feelings last more than a few days or feel too heavy, reach out to the CMO or your flight surgeon / behavioral health team. You don't have to carry it alone.",
  kind: "offline",
  icon: "medical",
};

function suggestionsFor(mood: CrewMood | null, missedWorkout: boolean, lowEnergy: boolean): Suggestion[] {
  const list: Suggestion[] = [];
  if (missedWorkout) list.push(S.logWorkout, S.mobility);
  switch (mood) {
    case "sad": list.push(S.signal, S.lofi, S.crew, S.orbital, S.gratitude); break;
    case "lonely": list.push(S.signal, S.crew, S.family, S.lofi, S.window); break;
    case "anxious": list.push(S.constellation, S.orbital, S.grounding, S.windMix); break;
    case "overloaded": list.push(S.thought, S.garden, S.constellation, S.windMix); break;
    case "tired": list.push(S.garden, S.windMix, S.water, S.rest); break;
    case "okay": list.push(S.lofi, S.garden, S.window); break;
    case "good":
    case "great": list.push(S.orbital, S.lofi, S.crew); break;
    default: list.push(S.lofi, S.constellation, S.orbital); break;
  }
  if (lowEnergy && !list.includes(S.water)) list.push(S.water);
  const unique = list.filter((item, index) => list.findIndex((x) => x.id === item.id) === index).slice(0, 6);
  if (mood === "sad" || mood === "lonely" || mood === "anxious" || mood === "overloaded") unique.push(MEDICAL_SUPPORT);
  return unique;
}

/* ------------------------------------------------------------------ */
/* Core reading                                                        */
/* ------------------------------------------------------------------ */

const clamp = (value: number, min = 0, max = 100) => Math.round(Math.min(max, Math.max(min, value)));
const HOUR = 3_600_000;

function exerciseSummary(exercise: ExerciseTrackerState, now: Date) {
  const today = missionDateKey(now);
  const byDate = new Map(exercise.logs.map((log) => [log.date, log]));
  const firstDate = exercise.logs[0]?.date;
  const target = exercise.settings.dailyTargetMinutes;
  let missedDays = 0;
  let partialDays = 0;
  for (let back = 1; back <= 3; back += 1) {
    const key = missionDateKey(new Date(now.getTime() - back * 24 * HOUR));
    if (!firstDate || key < firstDate) continue; // before tracking started — don't punish
    const log = byDate.get(key);
    if (!log || log.totalMinutes === 0) missedDays += 1;
    else if (log.complianceStatus !== "compliant") partialDays += 1;
  }
  return { todayMinutes: byDate.get(today)?.totalMinutes ?? 0, target, missedDays, partialDays, hasData: Boolean(firstDate) };
}

export function readCompanion(state: CompanionState, now = new Date()): CompanionReading {
  const name = state.name || (state.species ? PETS[state.species].defaultName : "Your companion");
  let ex = exerciseSummary(loadExerciseState(), now);
  let latestMood = state.moods[0] && now.getTime() - new Date(state.moods[0].at).getTime() < 36 * HOUR ? state.moods[0] : null;
  let recentCare = state.care.filter((c) => now.getTime() - new Date(c.at).getTime() < 24 * HOUR).length;
  const orbital = readOrbitalLogs().find((log) => now.getTime() - new Date(log.completedAt).getTime() < 24 * HOUR) ?? null;

  // Presentation scenarios override live data so the demo can show each state on stage.
  if (state.scenario === "missed-workouts") {
    ex = { ...ex, todayMinutes: 0, missedDays: 3, partialDays: 0, hasData: true };
    latestMood = latestMood ?? { at: now.toISOString(), mood: "okay" };
  } else if (state.scenario === "low-mood") {
    latestMood = { at: now.toISOString(), mood: "sad" };
    recentCare = 0;
  } else if (state.scenario === "thriving") {
    ex = { ...ex, todayMinutes: ex.target, missedDays: 0, partialDays: 0, hasData: true };
    latestMood = { at: now.toISOString(), mood: "great" };
    recentCare = Math.max(recentCare, 2);
  }

  const reasons: string[] = [];

  // Health ← exercise compliance
  let health = ex.hasData ? 96 : 74;
  health -= ex.missedDays * 22 + ex.partialDays * 8;
  health += Math.min(12, Math.round((ex.todayMinutes / Math.max(1, ex.target)) * 12));
  const lateInDay = now.getHours() >= 16;
  if (lateInDay && ex.todayMinutes < ex.target * 0.4) health -= 8;
  health = clamp(health, 12, 100);
  if (!ex.hasData) reasons.push("No workouts logged yet — log one so I can track our strength.");
  else if (ex.missedDays > 0) reasons.push(`${ex.missedDays} missed workout day${ex.missedDays > 1 ? "s" : ""} in the last 3 days — my strength is fading.`);
  else if (ex.partialDays > 0) reasons.push("Recent workouts were partial — close, keep going!");
  else reasons.push("Workouts are on track — I feel strong!");
  if (ex.todayMinutes > 0) reasons.push(`${ex.todayMinutes} of ${ex.target} exercise minutes logged today.`);

  // Happiness ← your mood check-in + recent wellbeing activities
  let happiness = latestMood ? MOOD_HAPPINESS[latestMood.mood] : 64;
  happiness += Math.min(18, recentCare * 6);
  if (orbital?.mood === "Calmer") happiness += 8;
  if (orbital?.mood === "More tense") happiness -= 10;
  happiness = clamp(happiness, 8, 100);
  if (!latestMood) reasons.push("No mood check-in today — tell me how you feel.");
  if (recentCare > 0) reasons.push(`${recentCare} calming activit${recentCare > 1 ? "ies" : "y"} in the last 24 h lifted my spirits.`);
  if (orbital?.mood === "More tense") reasons.push("Your last Orbital Reset left you more tense — let's try something gentler.");

  const energy = clamp(health * 0.55 + happiness * 0.45 - (latestMood?.mood === "tired" ? 18 : 0));

  // Expression: mood drives the face, low health overrides when serious.
  const mood = latestMood?.mood ?? null;
  let expression: PetExpression;
  if (health < 38) expression = "unwell";
  else if (mood === "sad") expression = "sad";
  else if (mood === "lonely") expression = "lonely";
  else if (mood === "anxious" || mood === "overloaded") expression = "worried";
  else if (mood === "tired" || energy < 40) expression = "sleepy";
  else if (happiness >= 85 && health >= 75) expression = "joyful";
  else if (happiness >= 60) expression = "content";
  else expression = "calm";

  const lines: Record<PetExpression, [string, string]> = {
    joyful: ["Over the moon!", `We're glowing today! Thanks for looking after us. ✨`],
    content: ["Feeling good", "Steady orbit. Want to do something cosy together?"],
    calm: ["Calm & quiet", "I'm here. A little check-in or stretch would brighten my day."],
    sleepy: ["A bit sleepy", "My battery is low… maybe some water and a slow break?"],
    worried: ["A little wobbly", "My tummy feels fluttery like yours. Let's breathe together for a minute?"],
    sad: ["Feeling blue", "I feel a bit sad too. It's okay. Can we listen to something soft together?"],
    lonely: ["Missing someone", "I miss home too. Want to hear a signal from a friend, or message the crew?"],
    unwell: ["Not feeling strong", "We missed some workouts and my legs feel wobbly. A short session would help us both!"],
  };

  const [headline, speech] = lines[expression];
  const missedWorkout = ex.missedDays > 0 || health < 55 || (lateInDay && ex.todayMinutes === 0);

  return {
    health,
    happiness,
    energy,
    expression,
    headline: `${name} · ${headline}`,
    speech,
    reasons,
    suggestions: suggestionsFor(mood, missedWorkout, energy < 45),
    exercise: ex,
    latestMood,
  };
}
