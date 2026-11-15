/**
 * Hackathon-prototype account helpers.
 *
 * Everything stays in this browser (localStorage). Passwords are salted and
 * hashed with SHA-256 instead of being stored as plain text, but this is NOT a
 * substitute for a real authentication service.
 */

export type DemoUser = { name: string; email: string };

type StoredAccount = DemoUser & { salt: string; hash: string; createdAt: string };

const ACCOUNTS_KEY = "astrapulse:accounts";
const SESSION_KEY = "astrapulse:session";
const LEGACY_USER_KEY = "astrapulse:prototype-user";

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

function readAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function randomSalt(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Fallback for non-secure contexts (plain http): simple FNV-1a hash.
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `fnv-${(h >>> 0).toString(16)}`;
}

export type CreateResult = { ok: true; user: DemoUser } | { ok: false; error: "exists" };

export async function createAccount(input: { name: string; email: string; password: string }): Promise<CreateResult> {
  const email = normalizeEmail(input.email);
  const accounts = readAccounts();
  if (accounts.some((account) => account.email === email)) return { ok: false, error: "exists" };

  const salt = randomSalt();
  const hash = await hashPassword(input.password, salt);
  const name = input.name.trim() || "Crew Member";
  writeAccounts([...accounts, { name, email, salt, hash, createdAt: new Date().toISOString() }]);
  return { ok: true, user: { name, email } };
}

export type LoginResult = { ok: true; user: DemoUser } | { ok: false; error: "no-account" | "wrong-password" };

export async function verifyLogin(emailInput: string, password: string): Promise<LoginResult> {
  const email = normalizeEmail(emailInput);
  const account = readAccounts().find((item) => item.email === email);
  if (!account) return { ok: false, error: "no-account" };
  const hash = await hashPassword(password, account.salt);
  if (hash !== account.hash) return { ok: false, error: "wrong-password" };
  return { ok: true, user: { name: account.name, email: account.email } };
}

export function saveSession(user: DemoUser, remember: boolean) {
  const payload = JSON.stringify(user);
  try {
    (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, payload);
    // keep the key the rest of the app already knows about
    localStorage.setItem(LEGACY_USER_KEY, payload);
  } catch {
    /* storage unavailable: carry on without a saved session */
  }
}

export function getSession(): DemoUser | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as DemoUser) : null;
  } catch {
    return null;
  }
}
