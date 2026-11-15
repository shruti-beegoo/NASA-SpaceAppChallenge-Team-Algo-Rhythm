"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  Activity,
  ArrowUpRight,
  Check,
  ChevronDown,
  Globe,
  HeartPulse,
  Play,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import "lenis/dist/lenis.css";
import PlanetCanvas from "./PlanetCanvas";
import { LaunchAuth, type AuthMode } from "@/components/auth/LaunchAuth";
import s from "./home.module.css";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */

const rd = (ms: number) => ({ "--rd": `${ms}ms` }) as CSSProperties;
const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

function Icon({ children, strokeWidth = 1.6 }: { children: ReactNode; strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const icons = {
  pulse: (
    <Icon>
      <path d="M3 12h4l2-5 4 10 2-5h6" />
    </Icon>
  ),
  scan: (
    <Icon>
      <path d="M3 7V5a2 2 0 0 1 2-2h2" />
      <path d="M17 3h2a2 2 0 0 1 2 2v2" />
      <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
      <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
      <circle cx="12" cy="12" r="3" />
    </Icon>
  ),
  bolt: (
    <Icon>
      <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z" />
    </Icon>
  ),
  shield: (
    <Icon>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </Icon>
  ),
  leads: (
    <Icon>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </Icon>
  ),
  globe: (
    <Icon>
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z" />
    </Icon>
  ),
  arrow: (
    <Icon strokeWidth={2}>
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </Icon>
  ),
};

/* ------------------------------------------------------------------ */
/* content                                                             */
/* ------------------------------------------------------------------ */

const HERO_POINTS = [
  { icon: WifiOff, title: "Offline-first", body: "Works beyond Earth connectivity" },
  { icon: Activity, title: "Baseline-aware", body: "Personal trends, not generic averages" },
  { icon: ShieldCheck, title: "Explainable", body: "Every status includes a reason" },
];

function UkFlag() {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return (
    <svg viewBox="0 0 60 30" width="18" height="12" aria-hidden="true" className={s.flag}>
      <clipPath id={`c${uid}`}><path d="M0 0v30h60V0z" /></clipPath>
      <clipPath id={`t${uid}`}><path d="M30 15h30v15zv15H0zH0V0zV0h30z" /></clipPath>
      <g clipPath={`url(#c${uid})`}>
        <path d="M0 0v30h60V0z" fill="#012169" />
        <path d="M0 0l60 30m0-30L0 30" stroke="#fff" strokeWidth="6" />
        <path d="M0 0l60 30m0-30L0 30" clipPath={`url(#t${uid})`} stroke="#C8102E" strokeWidth="4" />
        <path d="M30 0v30M0 15h60" stroke="#fff" strokeWidth="10" />
        <path d="M30 0v30M0 15h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}

function LanguageMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div className={s.lang} ref={ref}>
      <button
        type="button"
        className={s.langBtn}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Globe size={15} strokeWidth={1.8} aria-hidden="true" />
        <UkFlag />
        English
        <ChevronDown size={14} strokeWidth={2} aria-hidden="true" className={open ? s.chevOpen : undefined} />
      </button>
      {open && (
        <div className={s.langMenu} role="listbox" aria-label="Language">
          <button type="button" role="option" aria-selected="true" className={s.langItem} onClick={() => setOpen(false)}>
            <UkFlag /> English <Check size={14} aria-hidden="true" className={s.langCheck} />
          </button>
          <span className={s.langSoon}>More languages coming soon</span>
        </div>
      )}
    </div>
  );
}

const FEATURES = [
  {
    icon: icons.pulse,
    title: "Cardiovascular baseline",
    body: "Blood pressure, heart rate, symptoms and context compared against each astronaut's own in-mission baseline.",
    href: "/dashboard",
  },
  {
    icon: icons.scan,
    title: "Dermatological triage",
    body: "Image review with structured uncertainty, offline fallback guidance, and contextual follow-up questions.",
    href: "/dashboard/skin",
  },
  {
    icon: icons.bolt,
    title: "Exercise compliance",
    body: "Mandatory exercise planning, completion logging, compliance tracking, and in-app smart reminders.",
    href: "/dashboard",
  },
  {
    icon: icons.shield,
    title: "Immune surveillance",
    body: "Trends for IgM repertoire, T-cell function, cytokine activity, and latent-virus reactivation.",
    href: "/dashboard",
  },
  {
    icon: icons.leads,
    title: "Mental wellbeing",
    body: "A cute companion pet that mirrors your mood and workouts, the Innerstellar calm observatory, and the Orbital Reset breathing game.",
    href: "/dashboard/companion",
  },
  {
    icon: icons.globe,
    title: "Habitat environment",
    body: "Simulated cabin atmosphere and ECLSS status, health correlations, and scheduled safety checks.",
    href: "/dashboard/environment",
  },
];

const BARS = [62, 88, 47, 95, 71, 80, 58];

const ROWS = [
  { label: "Readings logged", w: 90 },
  { label: "Exercise plan", w: 72 },
  { label: "Symptom check-ins", w: 48 },
  { label: "Follow-ups closed", w: 34 },
];

const STATS = [
  { value: "3", label: "Explainable status levels" },
  { value: "7 & 30", label: "Day health trends" },
  { value: "100%", label: "Local-first storage" },
  { value: "6", label: "Crew-health modules" },
];

const FOOTER_COLS = [
  {
    title: "Monitor",
    links: [
      { label: "Health console", href: "/dashboard" },
      { label: "Skin triage", href: "/dashboard/skin" },
      { label: "Orbital Reset", href: "/dashboard/wellness" },
      { label: "Companion", href: "/dashboard/companion" },
      { label: "Innerstellar", href: "/dashboard/innerstellar" },
    ],
  },
  {
    title: "Habitat",
    links: [
      { label: "Environment", href: "/dashboard/environment" },
      { label: "Modules", href: "#features" },
      { label: "How it works", href: "#mission" },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "Space Apps 2026", href: "#mission" },
      { label: "Safety notice", href: "#safety" },
      { label: "Back to top", href: "#top" },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* page                                                                */
/* ------------------------------------------------------------------ */

export default function HomePage({ fontClassName }: { fontClassName?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthOpen(true);
  };
  const [year, setYear] = useState<number | null>(null);

  // year computed on the client (avoids a server/client mismatch around New Year)
  useEffect(() => setYear(new Date().getFullYear()), []);

  // match the page background outside the wrapper (overscroll, etc.)
  useEffect(() => {
    const html = document.documentElement;
    const prevBody = document.body.style.backgroundColor;
    const prevHtml = html.style.backgroundColor;
    document.body.style.backgroundColor = "#0a0608";
    html.style.backgroundColor = "#0a0608";
    return () => {
      document.body.style.backgroundColor = prevBody;
      html.style.backgroundColor = prevHtml;
    };
  }, []);

  // staggered scroll reveal
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      els.forEach((el) => el.setAttribute("data-shown", ""));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-shown", "");
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.18, rootMargin: "0px 0px -8% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Lenis smooth scroll
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let lenis: { raf: (t: number) => void; destroy: () => void } | null = null;
    let cancelled = false;

    import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return;
      lenis = new Lenis({ duration: 1.15, smoothWheel: true, touchMultiplier: 1.5, anchors: true });
      const loop = (t: number) => {
        lenis?.raf(t);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      lenis?.destroy();
    };
  }, []);

  return (
    <div ref={rootRef} className={cx(s.home, fontClassName)}>
      <PlanetCanvas className={s.planetCanvas} />

      <LaunchAuth open={authOpen} mode={authMode} onClose={() => setAuthOpen(false)} onModeChange={setAuthMode} />

      <div className={s.page} id="top">
        {/* ============ 1 · HERO ============ */}
        <header className={s.hero}>
          <nav className={s.nav} aria-label="Primary">
            <Link href="/" className={s.brand} aria-label="AstraPulse home">
              <span className={s.brandIcon} aria-hidden="true">
                <HeartPulse size={20} strokeWidth={2} />
              </span>
              <span className={s.brandWord}>
                <strong>ASTRA</strong>PULSE
              </span>
            </Link>
            <div className={s.navPill}>
              <LanguageMenu />
              <button type="button" className={cx(s.pillBtn, s.pillLogin)} onClick={() => openAuth("login")}>
                Log in
              </button>
              <button type="button" className={cx(s.pillBtn, s.pillSignup)} onClick={() => openAuth("signup")}>
                Sign up <ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </nav>

          <div className={s.heroInner}>
            <div className={s.badge} data-reveal style={rd(0)}>
              <span className={s.badgeTag}>NASA SPACE APPS 2026</span>
              <span className={s.badgeText}>Built for autonomous crew health support</span>
            </div>
            <h1 className={s.heroTitle} data-reveal style={rd(60)}>
              Health intelligence
              <br />
              <em>beyond Earth</em>
            </h1>
            <p className={s.heroSub} data-reveal style={rd(180)}>
              AstraPulse helps astronauts recognize cardiovascular changes, understand shifts from
              their personal baseline, and take informed action when Earth is hours away.
            </p>
            <div className={s.heroActions} data-reveal style={rd(300)}>
              <a href="#features" className={s.overview}>
                Overview
                <span className={s.playCircle} aria-hidden="true">
                  <Play size={13} fill="currentColor" strokeWidth={0} />
                </span>
              </a>
            </div>
          </div>

          <div className={s.heroStrip} data-reveal style={rd(420)}>
            <p className={s.stripLabel}>Designed for the realities of long-duration missions</p>
            <div className={s.stripGrid}>
              {HERO_POINTS.map(({ icon: PointIcon, title, body }) => (
                <div key={title} className={s.stripCell}>
                  <PointIcon className={s.stripIcon} size={22} strokeWidth={1.7} aria-hidden="true" />
                  <div>
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={s.sideLabel} aria-hidden="true">
            <span className={s.sideDot} />
            AUTONOMOUS CREW HEALTH SYSTEM
          </div>
        </header>

        {/* ============ 2 · FEATURES ============ */}
        <section className={cx(s.section, s.features)} id="features">
          <div className={s.sectionHead}>
            <span className={s.eyebrow} data-reveal>
              Everything in orbit
            </span>
            <h2 data-reveal style={rd(80)}>
              One console for the whole crew-health picture
            </h2>
            <p data-reveal style={rd(160)}>
              Cardiovascular trends, skin triage, exercise, immunity, wellbeing and the cabin
              environment, all stored locally on the device and readable at a glance.
            </p>
          </div>

          <div className={s.featureGrid}>
            {FEATURES.map((f, i) => (
              <Link key={f.title} href={f.href} className={s.card} data-reveal style={rd(i * 90)}>
                <div className={s.cardIcon}>{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.body}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* ============ 3 · SHOWCASE + STATS ============ */}
        <section className={cx(s.section, s.showcase)} id="mission">
          <div className={s.showcaseGrid}>
            <div className={s.showcaseCopy}>
              <span className={s.eyebrow} data-reveal>
                Monitor → Detect → Explain → Act
              </span>
              <h2 data-reveal style={rd(90)}>
                See a change before it becomes a trend
              </h2>
              <p data-reveal style={rd(180)}>
                Every reading is compared with the astronaut&apos;s own baseline. When indicators
                drift, AstraPulse moves from Stable to Observe to Action Required and explains
                exactly why, with a checklist and a follow-up reminder.
              </p>
              <div data-reveal style={rd(270)}>
                <Link href="/dashboard" className={cx(s.btn, s.btnPrimary)}>
                  Open health console {icons.arrow}
                </Link>
              </div>
            </div>

            <div className={s.dashboard} data-reveal style={rd(160)} aria-hidden="true">
              <div className={s.dashTop}>
                <span className={s.dashTitle}>Cardiovascular · Mission day 42</span>
                <span className={s.dashLive}>
                  <span className={s.dashDot} />
                  Live
                </span>
              </div>
              <div className={s.dashBars}>
                {BARS.map((h, i) => (
                  <span
                    key={i}
                    className={s.dashBar}
                    style={{ height: `${h}%`, animationDelay: `${i * 90}ms` }}
                  />
                ))}
              </div>
              <div className={s.dashRows}>
                {ROWS.map((r) => (
                  <div key={r.label} className={s.dashRow}>
                    <span>{r.label}</span>
                    <span className={s.dashTrack}>
                      <span className={s.dashFill} style={{ "--w": `${r.w}%` } as CSSProperties} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={s.stats}>
            {STATS.map((st, i) => (
              <div key={st.label} className={s.stat} data-reveal style={rd(i * 80)}>
                <div className={s.statValue}>{st.value}</div>
                <div className={s.statLabel}>{st.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ============ 4 · CTA + FOOTER ============ */}
        <section className={cx(s.section, s.cta)} id="cta">
          <div className={s.ctaCard}>
            <span className={s.eyebrow} data-reveal style={rd(60)}>
              Ready when you are
            </span>
            <h2 data-reveal style={rd(140)}>
              Put crew health on a steady trajectory
            </h2>
            <p data-reveal style={rd(220)}>
              Record a reading in seconds. Runs offline with simulated data. Your health information
              stays on this device.
            </p>
            <div className={cx(s.heroActions, s.ctaActions)} data-reveal style={rd(300)}>
              <Link href="/dashboard" className={cx(s.btn, s.btnPrimary)}>
                Open health console {icons.arrow}
              </Link>
              <Link href="/dashboard/wellness" className={cx(s.btn, s.btnOutline)}>
                Try Orbital Reset
              </Link>
            </div>
          </div>

          <footer className={s.footer}>
            <div className={s.footerBrand}>
              <span className={s.brand}>
                <span className={s.brandIcon} aria-hidden="true">
                  <HeartPulse size={20} strokeWidth={2} />
                </span>
                <span className={s.brandWord}>
                  <strong>ASTRA</strong>PULSE
                </span>
              </span>
              <p>Offline-first health monitoring for long-duration missions.</p>
            </div>
            <div className={s.footerCols}>
              {FOOTER_COLS.map((col) => (
                <div key={col.title} className={s.footerCol}>
                  <h4>{col.title}</h4>
                  {col.links.map((l) =>
                    l.href.startsWith("#") ? (
                      <a key={l.label} href={l.href}>
                        {l.label}
                      </a>
                    ) : (
                      <Link key={l.label} href={l.href}>
                        {l.label}
                      </Link>
                    )
                  )}
                </div>
              ))}
            </div>
          </footer>

          <p className={s.disclaimer} id="safety">
            Hackathon prototype for decision support and education. It is not a medical device and
            does not replace a qualified medical professional, validated hardware, or official
            mission medical procedures.
          </p>
          <p className={s.copyright}>
            © {year ?? ""} Algo-Rhythm · AstraPulse — Built among the stars.
          </p>
        </section>
      </div>
    </div>
  );
}
