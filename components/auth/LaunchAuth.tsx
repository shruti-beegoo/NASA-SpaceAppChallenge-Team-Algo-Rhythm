"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, HeartPulse, LockKeyhole, Mail, Rocket, UserRound, X } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";
import { Shuttle } from "@/components/auth/Shuttle";
import { createAccount, saveSession, verifyLogin, type DemoUser } from "@/lib/auth-demo";
import s from "./launch-auth.module.css";

export type AuthMode = "login" | "signup";
type Phase = "launching" | "ready" | "liftoff";

interface LaunchAuthProps {
  open: boolean;
  mode: AuthMode;
  onClose: () => void;
  onModeChange: (mode: AuthMode) => void;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// deterministic pseudo-random so the streaks look natural but never change between renders
const rnd = (i: number, k: number) => {
  const x = Math.sin((i + 1) * k) * 10000;
  return x - Math.floor(x);
};

const STRENGTH_LABELS = ["Too short", "Weak", "Okay", "Strong", "Excellent"];

export function LaunchAuth({ open, mode, onClose, onModeChange }: LaunchAuthProps) {
  const router = useRouter();
  const { copy } = useLocale();
  const a = copy.auth;
  const titleId = useId();
  const cardRef = useRef<HTMLElement>(null);
  const timers = useRef<number[]>([]);

  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<Phase>("launching");
  const [closing, setClosing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [welcome, setWelcome] = useState("");

  const isLogin = mode === "login";

  const streaks = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        left: rnd(i, 12.9898) * 100,
        delay: rnd(i, 78.233) * -3,
        dur: 0.7 + rnd(i, 39.346) * 0.9,
        height: 40 + rnd(i, 11.13) * 110,
        opacity: 0.25 + rnd(i, 5.7) * 0.55,
      })),
    [],
  );

  const sparks = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        x: (rnd(i, 3.3) - 0.5) * 70,
        delay: rnd(i, 9.1) * -2,
        dur: 0.9 + rnd(i, 4.7) * 0.9,
      })),
    [],
  );

  useEffect(() => setMounted(true), []);

  // open: ignition + rise, then reveal the form
  useEffect(() => {
    if (!open) return;
    setPhase("launching");
    setClosing(false);
    setError("");
    setNotice("");
    setBusy(false);
    setPassword("");
    setShowPassword(false);
    setWelcome("");

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const ready = window.setTimeout(() => setPhase("ready"), prefersReducedMotion() ? 80 : 1500);

    return () => {
      window.clearTimeout(ready);
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // put the cursor in the first field once the form is revealed or the mode changes
  useEffect(() => {
    if (!open || phase !== "ready") return;
    const id = window.setTimeout(() => {
      cardRef.current?.querySelector<HTMLInputElement>("input:not([type=checkbox])")?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(id);
  }, [open, phase, mode]);

  const requestClose = useCallback(() => {
    if (phase === "liftoff" || closing) return;
    setClosing(true);
    const id = window.setTimeout(onClose, prefersReducedMotion() ? 0 : 320);
    timers.current.push(id);
  }, [phase, closing, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, requestClose]);

  function selectMode(next: AuthMode) {
    if (next === mode || busy) return;
    setError("");
    setNotice("");
    setShowPassword(false);
    setPassword("");
    onModeChange(next);
  }

  function liftoff(user: DemoUser | null) {
    setWelcome(user ? user.name.split(" ")[0] : "");
    setPhase("liftoff");
    const id = window.setTimeout(() => router.push("/dashboard"), prefersReducedMotion() ? 400 : 2300);
    timers.current.push(id);
  }

  function fail(message: string) {
    setError(message);
    setBusy(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || phase !== "ready") return;

    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const pw = String(data.get("password") ?? "");
    setError("");
    setNotice("");
    setBusy(true);

    try {
      if (!isLogin) {
        if (pw.length < 8) return fail(a.passwordHint);
        if (pw !== String(data.get("confirmPassword") ?? "")) return fail(a.mismatch);

        const result = await createAccount({ name: String(data.get("name") ?? ""), email, password: pw });
        if (!result.ok) return fail("An account with this email already exists. Log in instead.");
        saveSession(result.user, true);
        liftoff(result.user);
      } else {
        const result = await verifyLogin(email, pw);
        if (!result.ok) {
          return fail(
            result.error === "no-account"
              ? "No account found for this email. Sign up first."
              : "Incorrect password. Please try again.",
          );
        }
        saveSession(result.user, data.get("remember") === "on");
        liftoff(result.user);
      }
    } catch {
      fail("Something went wrong. Please try again.");
    }
  }

  const strength = useMemo(() => {
    if (password.length < 8) return 0;
    let score = 1;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;
    return score;
  }, [password]);

  if (!mounted || !open) return null;

  const statusText =
    phase === "launching"
      ? "PRE-LAUNCH SEQUENCE"
      : phase === "ready"
        ? "ALL SYSTEMS GO"
        : welcome
          ? `LIFTOFF · WELCOME ABOARD, ${welcome.toUpperCase()}`
          : "LIFTOFF";

  return createPortal(
    <div
      className={s.overlay}
      data-phase={phase}
      data-closing={closing ? "" : undefined}
      data-lenis-prevent
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className={s.sky} aria-hidden="true">
        <div className={s.nebula} />
        <div className={`${s.stars} ${s.starsFar}`} />
        <div className={s.stars} />
        <div className={s.streaks}>
          {streaks.map((streak, i) => (
            <i
              key={i}
              style={
                {
                  "--l": `${streak.left}%`,
                  "--dl": streak.delay,
                  "--d": streak.dur,
                  "--h": streak.height,
                  opacity: streak.opacity,
                } as CSSProperties
              }
            />
          ))}
        </div>
        <div className={s.horizon} />
      </div>

      <button className={s.close} type="button" onClick={requestClose} aria-label={a.close} disabled={phase === "liftoff"}>
        <X size={18} />
      </button>

      <div className={s.layout}>
        <div className={s.stage} aria-hidden="true">
          <div className={s.brand}>
            <span><HeartPulse size={18} /></span>
            <p><b>ASTRA</b>PULSE</p>
          </div>

          <div className={s.ship}>
            <div className={s.hoverWrap}>
              <div className={s.glow} />
              <Shuttle className={s.shuttle} />
              <div className={s.flames}>
                <i className={`${s.flame} ${s.flameSide} ${s.flameL}`} />
                <i className={`${s.flame} ${s.flameSide} ${s.flameR}`} />
                <i className={`${s.flame} ${s.flameMain}`} />
              </div>
              <div className={s.sparks}>
                {sparks.map((spark, i) => (
                  <b key={i} style={{ "--x": `${spark.x}%`, "--dl": spark.delay, "--t": spark.dur } as CSSProperties} />
                ))}
              </div>
            </div>
          </div>
        </div>

        <section ref={cardRef} className={s.card} inert={phase !== "ready"}>
          <div className={s.tabs} role="tablist" aria-label="Choose authentication mode">
            <button type="button" role="tab" aria-selected={isLogin} className={isLogin ? s.tabActive : ""} onClick={() => selectMode("login")}>
              {a.login}
            </button>
            <button type="button" role="tab" aria-selected={!isLogin} className={!isLogin ? s.tabActive : ""} onClick={() => selectMode("signup")}>
              {a.signup}
            </button>
          </div>

          <div key={mode} className={s.swap}>
            <h1 id={titleId} className={s.title}>{isLogin ? a.welcome : a.join}</h1>
            <p className={s.intro}>{isLogin ? a.loginIntro : a.signupIntro}</p>

            <form className={s.form} onSubmit={submit}>
              {!isLogin && (
                <label className={s.field}>
                  <span>{a.fullName}</span>
                  <div className={s.input}>
                    <UserRound size={17} />
                    <input name="name" type="text" autoComplete="name" placeholder="Commander Rivera" required />
                  </div>
                </label>
              )}

              <label className={s.field}>
                <span>{a.email}</span>
                <div className={s.input}>
                  <Mail size={17} />
                  <input name="email" type="email" autoComplete="email" placeholder="crew@astrapulse.space" required />
                </div>
              </label>

              <label className={s.field}>
                <span>{a.password}</span>
                <div className={s.input}>
                  <LockKeyhole size={17} />
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    placeholder={isLogin ? "••••••••" : a.passwordHint}
                    minLength={isLogin ? undefined : 8}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                  <button type="button" className={s.eye} onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </label>

              {!isLogin && (
                <>
                  <div className={s.meter} data-level={strength} aria-hidden={password.length === 0}>
                    <div><i /><i /><i /><i /></div>
                    <small>{password.length === 0 ? a.passwordHint : STRENGTH_LABELS[strength]}</small>
                  </div>
                  <label className={s.field}>
                    <span>{a.confirmPassword}</span>
                    <div className={s.input}>
                      <LockKeyhole size={17} />
                      <input name="confirmPassword" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder={a.repeatPassword} required />
                    </div>
                  </label>
                </>
              )}

              {isLogin ? (
                <div className={s.row}>
                  <label className={s.check}>
                    <input type="checkbox" name="remember" defaultChecked />
                    <span>{a.remember}</span>
                  </label>
                  <button type="button" className={s.link} onClick={() => { setError(""); setNotice(a.recovery); }}>
                    {a.forgot}
                  </button>
                </div>
              ) : (
                <label className={s.check}>
                  <input type="checkbox" name="terms" required />
                  <span>{a.terms}</span>
                </label>
              )}

              {error && <p className={s.error} role="alert">{error}</p>}
              {notice && <p className={s.notice} role="status">{notice}</p>}

              <button type="submit" className={s.submit} disabled={busy}>
                <span>{busy ? "Checking crew manifest…" : isLogin ? a.enterConsole : a.createAccount}</span>
                {busy ? <i className={s.spinner} /> : <Rocket size={18} />}
              </button>
            </form>

            <button type="button" className={s.guest} onClick={() => liftoff(null)} disabled={busy}>
              Continue as guest <ArrowRight size={15} />
            </button>
            <p className={s.note}>{a.note}</p>
          </div>
        </section>
      </div>

      <p className={s.status} aria-live="polite">
        <i />
        {statusText}
      </p>
    </div>,
    document.body,
  );
}
