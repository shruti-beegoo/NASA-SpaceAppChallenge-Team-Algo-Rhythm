"use client";

import Link from "next/link";
import { useEffect, useState, type PointerEvent as ReactPointerEvent } from "react";
import { AuthPortal, type AuthMode } from "@/components/AuthPortal";
import { persistLocale } from "@/lib/i18n";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Check,
  Brain,
  Dumbbell,
  ChevronDown,
  Globe2,
  HeartPulse,
  Menu,
  Play,
  Radio,
  ShieldCheck,
  WifiOff,
  X,
} from "lucide-react";

interface NavLink {
  label: string;
  href: string;
  isActive?: boolean;
}

interface ResponsiveHeroBannerProps {
  navLinks?: NavLink[];
  ctaButtonText?: string;
  ctaButtonHref?: string;
  badgeText?: string;
  badgeLabel?: string;
  title?: string;
  titleLine2?: string;
  description?: string;
  primaryButtonText?: string;
  primaryButtonHref?: string;
  secondaryButtonText?: string;
  secondaryButtonHref?: string;
  showHeroActions?: boolean;
}

const defaultNavLinks: NavLink[] = [
  { label: "Home", href: "/", isActive: true },
];

const languageOptions = [
  { label: "English", code: "en", flag: "/flags/en.svg" }, { label: "Español", code: "es", flag: "/flags/es.svg" }, { label: "Français", code: "fr", flag: "/flags/fr.svg" },
];

type HeroCopy = { home: string; language: string; login: string; signup: string; badge: string; title: string; titleLine2: string; description: string; capabilityHeading: string; offline: string; baseline: string; explainable: string; worksOffline: string; personalTrends: string; statusReason: string };
const heroTranslations: Record<string, HeroCopy> = {
  en: { home: "Home", language: "Language", login: "Log in", signup: "Sign up", badge: "Built for autonomous crew health support", title: "Health intelligence", titleLine2: "beyond Earth", description: "AstraPulse helps astronauts recognize cardiovascular changes, understand shifts from their personal baseline, and take informed action when Earth is hours away.", capabilityHeading: "Designed for the realities of long-duration missions", offline: "Offline-first", baseline: "Baseline-aware", explainable: "Explainable", worksOffline: "Works beyond Earth connectivity", personalTrends: "Personal trends, not generic averages", statusReason: "Every status includes a reason" },
  es: { home: "Inicio", language: "Idioma", login: "Iniciar sesión", signup: "Registrarse", badge: "Soporte autónomo para la salud de la tripulación", title: "Inteligencia de salud", titleLine2: "más allá de la Tierra", description: "AstraPulse ayuda a los astronautas a reconocer cambios cardiovasculares, entender su línea base personal y actuar cuando la Tierra está a horas de distancia.", capabilityHeading: "Diseñado para misiones de larga duración", offline: "Primero sin conexión", baseline: "Línea base personal", explainable: "Explicable", worksOffline: "Funciona sin conexión terrestre", personalTrends: "Tendencias personales, no promedios", statusReason: "Cada estado incluye una razón" },
  fr: { home: "Accueil", language: "Langue", login: "Se connecter", signup: "S’inscrire", badge: "Soutien autonome à la santé de l’équipage", title: "Intelligence santé", titleLine2: "au-delà de la Terre", description: "AstraPulse aide les astronautes à repérer les changements cardiovasculaires, comprendre leur référence personnelle et agir lorsque la Terre est à des heures de distance.", capabilityHeading: "Conçu pour les missions de longue durée", offline: "Hors ligne d’abord", baseline: "Référence personnelle", explainable: "Explicable", worksOffline: "Fonctionne sans connexion terrestre", personalTrends: "Tendances personnelles, pas des moyennes", statusReason: "Chaque état est justifié" },
  de: { home: "Startseite", language: "Sprache", login: "Anmelden", signup: "Registrieren", badge: "Autonome Gesundheitsunterstützung für die Crew", title: "Gesundheitsintelligenz", titleLine2: "jenseits der Erde", description: "AstraPulse hilft Astronauten, kardiovaskuläre Veränderungen zu erkennen, die persönliche Basis zu verstehen und bei großer Entfernung zur Erde zu handeln.", capabilityHeading: "Für Langzeitmissionen entwickelt", offline: "Offline zuerst", baseline: "Persönliche Basis", explainable: "Nachvollziehbar", worksOffline: "Funktioniert ohne Erdverbindung", personalTrends: "Persönliche Trends statt Durchschnittswerte", statusReason: "Jeder Status enthält eine Begründung" },
  ru: { home: "Главная", language: "Язык", login: "Войти", signup: "Регистрация", badge: "Автономная поддержка здоровья экипажа", title: "Интеллект здоровья", titleLine2: "за пределами Земли", description: "AstraPulse помогает астронавтам замечать сердечно-сосудистые изменения, понимать личную норму и действовать при задержке связи с Землёй.", capabilityHeading: "Для длительных космических миссий", offline: "Сначала офлайн", baseline: "Личная норма", explainable: "Понятные решения", worksOffline: "Работает без связи с Землёй", personalTrends: "Личные тренды, а не средние значения", statusReason: "У каждого статуса есть объяснение" },
  zh: { home: "首页", language: "语言", login: "登录", signup: "注册", badge: "为自主航天员健康支持而设计", title: "健康智能", titleLine2: "超越地球", description: "AstraPulse 帮助宇航员识别心血管变化，了解个人基线，并在远离地球时采取行动。", capabilityHeading: "为长期太空任务而设计", offline: "离线优先", baseline: "个人基线", explainable: "可解释", worksOffline: "脱离地球连接也能运行", personalTrends: "个人趋势，而非通用平均值", statusReason: "每个状态都有原因" },
  ja: { home: "ホーム", language: "言語", login: "ログイン", signup: "登録", badge: "自律的なクルー健康支援", title: "健康インテリジェンス", titleLine2: "地球の先へ", description: "AstraPulse は宇宙飛行士が心血管の変化を把握し、個人の基準値を理解し、地球から遠い場所でも行動できるよう支援します。", capabilityHeading: "長期ミッションのために設計", offline: "オフライン優先", baseline: "個人基準", explainable: "説明可能", worksOffline: "地球との接続なしで動作", personalTrends: "一般平均ではなく個人の傾向", statusReason: "すべての状態に理由を表示" },
  ko: { home: "홈", language: "언어", login: "로그인", signup: "가입", badge: "자율 승무원 건강 지원", title: "건강 인텔리전스", titleLine2: "지구 너머", description: "AstraPulse는 우주비행사가 심혈관 변화를 파악하고 개인 기준을 이해하며 지구와 멀리 떨어진 곳에서도 행동하도록 돕습니다.", capabilityHeading: "장기 우주 임무를 위해 설계", offline: "오프라인 우선", baseline: "개인 기준", explainable: "설명 가능", worksOffline: "지구 연결 없이 작동", personalTrends: "일반 평균이 아닌 개인 추세", statusReason: "모든 상태에 이유 포함" },
  pt: { home: "Início", language: "Idioma", login: "Entrar", signup: "Criar conta", badge: "Suporte autônomo à saúde da tripulação", title: "Inteligência de saúde", titleLine2: "além da Terra", description: "AstraPulse ajuda astronautas a reconhecer mudanças cardiovasculares, entender sua linha de base pessoal e agir longe da Terra.", capabilityHeading: "Criado para missões de longa duração", offline: "Offline primeiro", baseline: "Linha de base pessoal", explainable: "Explicável", worksOffline: "Funciona sem conexão terrestre", personalTrends: "Tendências pessoais, não médias", statusReason: "Cada estado tem um motivo" },
  ar: { home: "الرئيسية", language: "اللغة", login: "تسجيل الدخول", signup: "إنشاء حساب", badge: "دعم مستقل لصحة الطاقم", title: "ذكاء صحي", titleLine2: "خارج الأرض", description: "يساعد AstraPulse رواد الفضاء على اكتشاف تغيرات القلب والأوعية وفهم خط الأساس الشخصي واتخاذ القرار بعيداً عن الأرض.", capabilityHeading: "مصمم للمهام طويلة المدى", offline: "دون اتصال أولاً", baseline: "خط أساس شخصي", explainable: "قابل للتفسير", worksOffline: "يعمل دون اتصال بالأرض", personalTrends: "اتجاهات شخصية لا متوسطات عامة", statusReason: "كل حالة لها سبب واضح" },
  hi: { home: "होम", language: "भाषा", login: "लॉग इन", signup: "साइन अप", badge: "स्वायत्त दल स्वास्थ्य सहायता", title: "स्वास्थ्य बुद्धिमत्ता", titleLine2: "पृथ्वी से परे", description: "AstraPulse अंतरिक्ष यात्रियों को हृदय संबंधी बदलाव पहचानने, अपनी व्यक्तिगत आधाररेखा समझने और पृथ्वी से दूर कार्रवाई करने में मदद करता है।", capabilityHeading: "लंबी अवधि के मिशनों के लिए निर्मित", offline: "ऑफलाइन पहले", baseline: "व्यक्तिगत आधाररेखा", explainable: "समझने योग्य", worksOffline: "पृथ्वी कनेक्शन के बिना काम", personalTrends: "औसत नहीं, व्यक्तिगत रुझान", statusReason: "हर स्थिति का कारण शामिल" },
  bn: { home: "হোম", language: "ভাষা", login: "লগ ইন", signup: "সাইন আপ", badge: "স্বয়ংসম্পূর্ণ ক্রু স্বাস্থ্য সহায়তা", title: "স্বাস্থ্য বুদ্ধিমত্তা", titleLine2: "পৃথিবীর বাইরে", description: "AstraPulse নভোচারীদের হৃদ্‌যন্ত্রের পরিবর্তন বুঝতে, ব্যক্তিগত বেসলাইন জানতে এবং পৃথিবী থেকে দূরে সিদ্ধান্ত নিতে সহায়তা করে।", capabilityHeading: "দীর্ঘমেয়াদি মিশনের জন্য তৈরি", offline: "অফলাইন অগ্রাধিকার", baseline: "ব্যক্তিগত বেসলাইন", explainable: "ব্যাখ্যাযোগ্য", worksOffline: "পৃথিবীর সংযোগ ছাড়াই কাজ করে", personalTrends: "সাধারণ গড় নয়, ব্যক্তিগত প্রবণতা", statusReason: "প্রতিটি স্ট্যাটাসে কারণ আছে" },
};

const telemetryParticles = Array.from({ length: 14 }, (_, index) => index);

export default function ResponsiveHeroBanner({
  navLinks = defaultNavLinks,
  ctaButtonText = "Launch console",
  ctaButtonHref = "/dashboard",
  badgeLabel = "NASA SPACE APPS 2026",
  badgeText = "Built for autonomous crew health support",
  title = "Health intelligence",
  titleLine2 = "beyond Earth",
  description = "AstraPulse helps astronauts recognize cardiovascular changes, understand shifts from their personal baseline, and take informed action when Earth is hours away.",
  primaryButtonText = "Open health console",
  primaryButtonHref = "/dashboard",
  secondaryButtonText = "Explore the mission",
  secondaryButtonHref = "#approach",
  showHeroActions = true,
}: ResponsiveHeroBannerProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [languageOpen, setLanguageOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("English");
  const [selectedLanguageCode, setSelectedLanguageCode] = useState("en");

  useEffect(() => {
    const savedCode = window.localStorage.getItem("astrapulse-language");
    const savedOption = languageOptions.find((option) => option.code === savedCode);
    if (savedOption) {
      setSelectedLanguage(savedOption.label);
      setSelectedLanguageCode(savedOption.code);
      document.documentElement.lang = savedOption.code;
    }
  }, []);

  function openAuth(mode: AuthMode) {
    setAuthMode(mode);
    setAuthOpen(true);
    setMobileMenuOpen(false);
  }

  function chooseLanguage(code: string) {
    const option = languageOptions.find((item) => item.code === code);
    if (!option) return;
    setSelectedLanguage(option.label);
    setSelectedLanguageCode(option.code);
    persistLocale(option.code as "en" | "es" | "fr");
    setLanguageOpen(false);
    setMobileMenuOpen(false);
  }

  const copy = heroTranslations[selectedLanguageCode] ?? heroTranslations.en;
  const translatedNavLinks = navLinks.map((link) => link.label === "Home" ? { ...link, label: copy.home } : link);

  function updateParallax(event: ReactPointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
    const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
    event.currentTarget.style.setProperty("--hero-parallax-x", `${horizontal * 18}px`);
    event.currentTarget.style.setProperty("--hero-parallax-y", `${vertical * 13}px`);
  }

  function resetParallax(event: ReactPointerEvent<HTMLElement>) {
    event.currentTarget.style.setProperty("--hero-parallax-x", "0px");
    event.currentTarget.style.setProperty("--hero-parallax-y", "0px");
  }

  return (
    <main className="hero-home">
      <section className="hero-stage" id="challenge" onPointerMove={updateParallax} onPointerLeave={resetParallax}>
        <img
          src="/images/mars-horizon.jpg"
          alt="The illuminated horizon of a planet in deep space"
          className="hero-background"
        />
        <div className="hero-vignette" aria-hidden="true" />
        <div className="hero-grid" aria-hidden="true" />
        <div className="hero-motion-layer" aria-hidden="true">
          <div className="hero-orbit-arc hero-orbit-arc-one" />
          <div className="hero-orbit-arc hero-orbit-arc-two" />
          <div className="hero-telemetry-particles">
            {telemetryParticles.map((particle) => <span className="hero-particle" key={particle} />)}
          </div>
          <div className="hero-shooting-star hero-shooting-star-one" />
          <div className="hero-shooting-star hero-shooting-star-two" />
        </div>

        <header className="hero-header">
          <Link href="/" className="hero-logo" aria-label="AstraPulse home">
            <span className="hero-logo-mark"><HeartPulse size={19} /></span>
            <span><b>ASTRA</b>PULSE</span>
          </Link>

          <nav className="hero-desktop-nav" aria-label="Main navigation">
            <div className="hero-nav-capsule">
              {translatedNavLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className={link.isActive ? "is-active" : ""}
                >
                  {link.label}
                </Link>
              ))}
              <div className="hero-language-wrap">
                <button type="button" className="hero-language-button" onClick={() => setLanguageOpen((open) => !open)} aria-expanded={languageOpen} aria-haspopup="listbox"><Globe2 size={14} /> <img className="language-flag" src={languageOptions.find((option) => option.label === selectedLanguage)?.flag} alt="" /> {selectedLanguage} <ChevronDown size={13} className={languageOpen ? "is-open" : ""} /></button>
                {languageOpen && <div className="hero-language-menu" role="listbox" aria-label="Select interface language">{languageOptions.map((option) => <button type="button" role="option" aria-selected={selectedLanguage === option.label} key={option.code} onClick={() => chooseLanguage(option.code)}><span className="language-option-label"><img className="language-flag" src={option.flag} alt="" />{option.label}</span>{selectedLanguage === option.label && <Check size={14} />}</button>)}</div>}
              </div>
              <button type="button" className="hero-auth-login" onClick={() => openAuth("login")}>{copy.login}</button>
              <button type="button" className="hero-nav-cta" onClick={() => openAuth("signup")}>
                {copy.signup}
                <ArrowUpRight size={16} />
              </button>
            </div>
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="hero-menu-button"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-menu"
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div id="mobile-menu" className={`hero-mobile-menu ${mobileMenuOpen ? "is-open" : ""}`}>
            {translatedNavLinks.map((link) => (
              <Link key={link.label} href={link.href} onClick={() => setMobileMenuOpen(false)}>
                {link.label}
                <ArrowUpRight size={15} />
              </Link>
            ))}
            <div className="hero-mobile-language"><Globe2 size={16} /><span>{copy.language}</span><select value={selectedLanguageCode} onChange={(event) => chooseLanguage(event.target.value)} aria-label={copy.language}>{languageOptions.map((option) => <option key={option.code} value={option.code}>{option.label}</option>)}</select></div>
            <button type="button" onClick={() => openAuth("login")}>{copy.login} <ArrowRight size={16} /></button>
            <button type="button" className="mobile-console-link" onClick={() => openAuth("signup")}>{copy.signup} <ArrowRight size={16} /></button>
          </div>
        </header>

        <div className="hero-content">
          <div className="hero-badge hero-reveal hero-reveal-1">
            <span>{badgeLabel}</span>
            <p>{copy.badge}</p>
          </div>

          <h1 className="hero-title hero-reveal hero-reveal-2">
            {copy.title}
            <br />
            <em>{copy.titleLine2}</em>
          </h1>

          <p className="hero-description hero-reveal hero-reveal-3">{copy.description}</p>

          {showHeroActions && <div className="hero-actions hero-reveal hero-reveal-4">
            {primaryButtonText && <Link href={primaryButtonHref} className="hero-primary-button">
              {primaryButtonText}
              <ArrowRight size={17} />
            </Link>}
            <Link href={secondaryButtonHref} className="hero-secondary-button" onClick={(event) => { if (secondaryButtonHref.startsWith("#")) { event.preventDefault(); document.getElementById(secondaryButtonHref.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" }); } }}>
              {secondaryButtonText}
              <span><Play size={13} fill="currentColor" /></span>
            </Link>
          </div>}
        </div>

        <div className="hero-capabilities hero-reveal hero-reveal-4" id="approach">
          <p>{copy.capabilityHeading}</p>
          <div className="capability-list">
            <div><WifiOff size={18} /><span><b>{copy.offline}</b><small>{copy.worksOffline}</small></span></div>
            <div><Activity size={18} /><span><b>{copy.baseline}</b><small>{copy.personalTrends}</small></span></div>
            <div><ShieldCheck size={18} /><span><b>{copy.explainable}</b><small>{copy.statusReason}</small></span></div>
          </div>
        </div>

        <div className="hero-orbit-label" aria-hidden="true">
          <span />
          AUTONOMOUS CREW HEALTH SYSTEM
        </div>
      </section>
      <section id="overview" className="homepage-overview" aria-labelledby="overview-title">
        <div className="homepage-overview-heading"><p className="hero-eyebrow">ASTRAPULSE · CREW HEALTH SYSTEM</p><h2 id="overview-title">Health support for missions beyond Earth.</h2><p>AstraPulse gives astronauts a clear, private view of the changes that matter during long-duration missions—especially when communication with Earth is delayed.</p></div>
        <div className="homepage-overview-grid"><article><span className="overview-icon"><HeartPulse size={20} /></span><h3>Monitor the baseline</h3><p>Track blood pressure, pulse, oxygen, respiration, radiation, immune markers, and other indicators against each crew member’s personal baseline.</p></article><article><span className="overview-icon"><Dumbbell size={20} /></span><h3>Act before risk escalates</h3><p>Use exercise compliance, skin triage, habitat checks, and trajectory forecasts to identify changes early and follow approved countermeasures.</p></article><article><span className="overview-icon"><WifiOff size={20} /></span><h3>Stay autonomous</h3><p>Health records remain available onboard while delayed communications, offline workflows, and ground-control handoffs support deep-space operations.</p></article><article><span className="overview-icon"><ShieldCheck size={20} /></span><h3>Understand the “why”</h3><p>Every status is paired with a readable explanation, reference range, trend, and recommended next step so astronauts can make informed decisions under pressure.</p></article><article><span className="overview-icon"><Brain size={20} /></span><h3>Prepare for tomorrow</h3><p>The trajectory engine projects physical resilience, cognitive drift, radiation exposure, and mental-preparedness prompts across the next 90 mission days.</p></article><article><span className="overview-icon"><Radio size={20} /></span><h3>Connect the crew</h3><p>Local crew communications, delayed ground uplinks, and onboard records help preserve care continuity when Earth is minutes or hours away.</p></article></div>
      </section>
      <AuthPortal open={authOpen} mode={authMode} onClose={() => setAuthOpen(false)} onModeChange={setAuthMode} />
    </main>
  );
}
