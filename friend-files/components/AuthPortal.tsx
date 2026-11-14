"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "@/components/LocaleProvider";
import {
  ArrowRight,
  Eye,
  EyeOff,
  HeartPulse,
  LockKeyhole,
  Mail,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";

export type AuthMode = "login" | "signup";

interface AuthPortalProps {
  open: boolean;
  mode: AuthMode;
  onClose: () => void;
  onModeChange: (mode: AuthMode) => void;
}

const orbitingAstronauts = [
  { orbit: "auth-orbit-one", astronaut: "auth-astronaut-one" },
  { orbit: "auth-orbit-two", astronaut: "auth-astronaut-two" },
  { orbit: "auth-orbit-three", astronaut: "auth-astronaut-three" },
  { orbit: "auth-orbit-four", astronaut: "auth-astronaut-four" },
  { orbit: "auth-orbit-five", astronaut: "auth-astronaut-five" },
  { orbit: "auth-orbit-six", astronaut: "auth-astronaut-six" },
] as const;

export function AuthPortal({ open, mode, onClose, onModeChange }: AuthPortalProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const { copy } = useLocale();

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open]);

  function selectMode(nextMode: AuthMode) {
    setError("");
    setShowPassword(false);
    onModeChange(nextMode);
  }

  function submitAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "");
    const password = String(formData.get("password") ?? "");

    if (mode === "signup") {
      const confirmation = String(formData.get("confirmPassword") ?? "");
      if (password !== confirmation) {
        setError(copy.auth.mismatch);
        return;
      }

      const name = String(formData.get("name") ?? "Crew Member");
      localStorage.setItem("astrapulse:prototype-user", JSON.stringify({ name, email }));
    }

    setError("");
    router.push("/dashboard");
  }

  if (!open) return null;

  const isLogin = mode === "login";

  return (
    <div className="auth-overlay" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <button className="auth-backdrop" type="button" onClick={onClose} aria-label={copy.auth.close} />

      <section className="auth-portal">
        <button className="auth-close" type="button" onClick={onClose} aria-label={copy.auth.close}>
          <X size={18} />
        </button>

        <div className="auth-visual" aria-hidden="true">
          <div className="auth-space-glow" />
          <div className="auth-stars" />
          <div className="auth-orbit-ring auth-ring-one" />
          <div className="auth-orbit-ring auth-ring-two" />
          <div className="auth-orbit-ring auth-ring-three" />
          <div className="auth-orbit-ring auth-ring-four" />

          {orbitingAstronauts.map(({ orbit, astronaut }) => (
            <div className={`auth-orbiting-figure ${orbit}`} key={orbit}>
              <img className={astronaut} src="/images/floating-astronaut.png" alt="" />
            </div>
          ))}

          <div className="auth-visual-brand">
            <span><HeartPulse size={22} /></span>
            <p>AUTONOMOUS CREW HEALTH</p>
            <h2>Stay connected to your health, wherever the mission leads.</h2>
          </div>
          <div className="auth-visual-status"><i /> SECURE LOCAL ACCESS</div>
        </div>

        <div className="auth-form-panel">
          <div className="auth-form-wrap">
            <div className="auth-mode-tabs" aria-label="Choose authentication mode">
              <button type="button" className={isLogin ? "active" : ""} onClick={() => selectMode("login")}>{copy.auth.login}</button>
              <button type="button" className={!isLogin ? "active" : ""} onClick={() => selectMode("signup")}>{copy.auth.signup}</button>
            </div>

            <div className="auth-heading">
              <span><Sparkles size={15} /> ASTRAPULSE ACCESS</span>
              <h1 id="auth-title">{isLogin ? copy.auth.welcome : copy.auth.join}</h1>
              <p>{isLogin ? copy.auth.loginIntro : copy.auth.signupIntro}</p>
            </div>

            <form className="auth-form" onSubmit={submitAuth}>
              {!isLogin && (
                <label>
                  <span>{copy.auth.fullName}</span>
                  <div className="auth-input-wrap"><UserRound size={16} /><input name="name" type="text" autoComplete="name" placeholder="Maya Khan" required /></div>
                </label>
              )}

              <label>
                <span>{copy.auth.email}</span>
                <div className="auth-input-wrap"><Mail size={16} /><input name="email" type="email" autoComplete="email" placeholder="crew@astrapulse.space" required /></div>
              </label>

              <label>
                <span>{copy.auth.password}</span>
                <div className="auth-input-wrap">
                  <LockKeyhole size={16} />
                  <input name="password" type={showPassword ? "text" : "password"} autoComplete={isLogin ? "current-password" : "new-password"} placeholder={copy.auth.passwordHint} minLength={8} required />
                  <button type="button" onClick={() => setShowPassword((shown) => !shown)} aria-label={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </label>

              {!isLogin && (
                <label>
                  <span>{copy.auth.confirmPassword}</span>
                  <div className="auth-input-wrap"><LockKeyhole size={16} /><input name="confirmPassword" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder={copy.auth.repeatPassword} minLength={8} required /></div>
                </label>
              )}

              {isLogin ? (
                <div className="auth-form-options">
                  <label className="auth-checkbox"><input type="checkbox" /> <span>{copy.auth.remember}</span></label>
                  <button type="button" onClick={() => setError(copy.auth.recovery)}>{copy.auth.forgot}</button>
                </div>
              ) : (
                <label className="auth-checkbox auth-terms"><input type="checkbox" required /> <span>{copy.auth.terms}</span></label>
              )}

              {error && <p className="auth-error" role="alert">{error}</p>}

              <button className="auth-submit" type="submit">
                {isLogin ? copy.auth.enterConsole : copy.auth.createAccount}
                <ArrowRight size={17} />
              </button>
            </form>

            <p className="auth-prototype-note">{copy.auth.note}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
