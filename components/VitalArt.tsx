import type { ReactNode } from "react";

/**
 * Themed, hand-drawn SVG illustrations for the banner strip at the top of each
 * health card. They are decorative only (aria-hidden) and carry no data.
 *
 * Colours come from CSS variables set by `data-art` on the card (see globals.css):
 *   --accent  contrast colour used for glow, fills and highlights
 */

export type ArtTheme = "rose" | "cyan" | "amber" | "orange" | "mint";

const THEME_BY_ID: Record<string, ArtTheme> = {
  // cardiovascular
  hrv: "rose",
  pulse: "rose",
  bp: "amber",
  // respiratory & gas exchange
  spo2: "cyan",
  respiration: "cyan",
  etco2: "cyan",
  // metabolic & thermal
  temperature: "amber",
  hydration: "amber",
  glucose: "amber",
  // space-hazard specific
  radiation: "orange",
  iop: "orange",
  bmd: "orange",
  muscle: "orange",
  // neuro & behavioural
  sleep: "mint",
  pvt: "mint",
  eda: "mint",
  symptoms: "mint",
  // immune markers
  igm: "rose",
  tcell: "cyan",
  cytokine: "amber",
  virus: "mint",
  // forecast page
  brain: "rose",
  checklist: "cyan",
  sim: "orange",
  timeline: "mint",
};

export function artTheme(id: string): ArtTheme {
  return THEME_BY_ID[id] ?? "cyan";
}

function Backdrop() {
  return (
    <>
      <path className="va-wave-fill" d="M0 88 V66 C40 46 70 82 112 60 S186 46 216 64 S284 76 320 50 V88 Z" />
      <path className="va-wave" d="M0 66 C40 46 70 82 112 60 S186 46 216 64 S284 76 320 50" />
      <g className="va-stars">
        <circle cx="24" cy="18" r="1.6" />
        <circle cx="62" cy="32" r="1" />
        <circle cx="104" cy="14" r="1.4" />
        <circle cx="146" cy="28" r="1" />
        <circle cx="186" cy="12" r="1.6" />
        <circle cx="206" cy="40" r="1" />
      </g>
      <circle className="va-halo" cx="252" cy="44" r="38" />
    </>
  );
}

const HEART = "M0 24 C-34 4 -26 -20 -10 -20 C-4 -20 0 -15 0 -12 C0 -15 4 -20 10 -20 C26 -20 34 4 0 24 Z";
const LUNG_L = "M-4 -20 V-2 C-4 12 -10 24 -22 24 C-34 24 -34 6 -28 -6 C-24 -14 -14 -20 -4 -20 Z";
const LUNG_R = "M4 -20 V-2 C4 12 10 24 22 24 C34 24 34 6 28 -6 C24 -14 14 -20 4 -20 Z";
const DROP = "M0 -28 C14 -8 22 0 22 10 A22 22 0 0 1 -22 10 C-22 0 -14 -8 0 -28 Z";

function Illustration({ id }: { id: string }): ReactNode {
  switch (id) {
    case "hrv":
      return (
        <>
          <path className="va-soft va-line" d={HEART} transform="translate(0 4) scale(.9)" />
          <path className="va-acc-line" d="M-34 6 H-24 L-19 -16 L-12 20 L-7 6 H2 L7 -22 L14 24 L19 6 H26 L30 -8 L34 6" />
          <path className="va-line va-thin" d="M-19 30 H7 M-19 27 V33 M7 27 V33" />
        </>
      );
    case "pulse":
      return (
        <>
          <path className="va-soft va-line" d={HEART} />
          <path className="va-acc-line" d="M-30 2 H-12 L-7 -10 L0 14 L6 -4 L10 2 H30" />
        </>
      );
    case "bp":
      return (
        <>
          <path className="va-line va-thick" d="M-28 14 A28 28 0 0 1 28 14" />
          <path className="va-acc-line va-thick" d="M-28 14 A28 28 0 0 1 -9 -11" />
          <path className="va-line va-thin" d="M-22 4 L-18 7 M0 -17 V-11 M22 4 L18 7" />
          <path className="va-acc-line" d="M0 14 L13 -9" />
          <circle className="va-acc" cx="0" cy="14" r="5" />
          <path className="va-line va-thin" d="M-18 24 H18" />
        </>
      );
    case "symptoms":
      return (
        <>
          <circle className="va-soft va-line" cx="-4" cy="-12" r="9" />
          <path className="va-soft va-line" d="M-24 26 C-24 6 16 6 16 26 Z" />
          <circle className="va-acc" cx="22" cy="-14" r="10" />
          <path className="va-dark" d="M17 -14 L21 -10 L28 -19" />
        </>
      );
    case "spo2":
      return (
        <>
          <path className="va-line" d="M0 -30 V-12 M0 -12 L-9 -3 M0 -12 L9 -3" />
          <path className="va-soft va-line" d={LUNG_L} />
          <path className="va-soft va-line" d={LUNG_R} />
          <circle className="va-acc" cx="-17" cy="4" r="4.2" />
          <circle className="va-acc" cx="-12" cy="16" r="2.6" />
          <circle className="va-acc" cx="17" cy="8" r="3.6" />
          <circle className="va-acc" cx="13" cy="-4" r="2.2" />
        </>
      );
    case "respiration":
      return (
        <>
          <g transform="scale(2.5) translate(-12 -12)">
            <path className="va-line va-w" d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2" />
            <path className="va-acc-line va-w" d="m9.6 4.6A2 2 0 1 1 11 8H2" />
            <path className="va-line va-w" d="M12.6 19.4A2 2 0 1 0 14 16H2" />
          </g>
          <circle className="va-acc" cx="-30" cy="-22" r="2.4" />
          <circle className="va-acc" cx="-24" cy="26" r="1.8" />
        </>
      );
    case "etco2":
      return (
        <>
          <path className="va-soft va-line" d="M-20 12 A10 10 0 0 1 -15 -8 A14 14 0 0 1 12 -10 A11 11 0 0 1 22 12 Z" />
          <text className="va-text" x="1" y="5" textAnchor="middle">CO₂</text>
          <circle className="va-acc" cx="-26" cy="-18" r="3" />
          <circle className="va-acc" cx="26" cy="-22" r="2.2" />
          <circle className="va-acc" cx="-30" cy="22" r="2" />
        </>
      );
    case "temperature":
      return (
        <>
          <rect className="va-soft va-line" x="-6" y="-28" width="12" height="40" rx="6" />
          <circle className="va-soft va-line" cx="0" cy="17" r="11" />
          <rect className="va-acc" x="-2.4" y="-6" width="4.8" height="24" rx="2.4" />
          <circle className="va-acc" cx="0" cy="17" r="6.5" />
          <path className="va-line va-thin" d="M12 -20 H19 M12 -11 H17 M12 -2 H19 M12 7 H17" />
        </>
      );
    case "hydration":
      return (
        <>
          <path className="va-soft va-line" d={DROP} />
          <path className="va-acc-line va-thin" d="M-11 8 C-11 14 -6 19 0 19" />
          <path className="va-soft va-line" d={DROP} transform="translate(-34 -8) scale(.34)" />
          <path className="va-acc" d={DROP} transform="translate(32 -14) scale(.3)" />
        </>
      );
    case "glucose":
      return (
        <>
          <path className="va-soft va-line" d={DROP} />
          <polygon className="va-acc-line va-thin" points="0,-1 9,4 9,14 0,19 -9,14 -9,4" />
          <circle className="va-acc" cx="30" cy="-18" r="2.6" />
          <circle className="va-acc" cx="-31" cy="12" r="2" />
        </>
      );
    case "radiation":
      return (
        <>
          <circle className="va-line va-thin" cx="0" cy="0" r="30" />
          {[0, 120, 240].map((rot) => (
            <path
              key={rot}
              className="va-acc-fill"
              transform={`rotate(${rot})`}
              d="M-4.5 -7.8 L-13 -22.5 A26 26 0 0 1 13 -22.5 L4.5 -7.8 A9 9 0 0 0 -4.5 -7.8 Z"
            />
          ))}
          <circle className="va-dark-fill" cx="0" cy="0" r="5" />
          <circle className="va-acc" cx="0" cy="0" r="2.6" />
        </>
      );
    case "iop":
      return (
        <>
          <path className="va-soft va-line" d="M-32 0 C-18 -20 18 -20 32 0 C18 20 -18 20 -32 0 Z" />
          <circle className="va-acc-soft va-acc-line" cx="0" cy="0" r="11" />
          <circle className="va-dark-fill" cx="0" cy="0" r="5" />
          <circle className="va-white" cx="-3.5" cy="-3.5" r="1.8" />
          <path className="va-acc-line va-thin" d="M-24 -26 L-18 -20 M24 -26 L18 -20" />
        </>
      );
    case "bmd":
      return (
        <g transform="rotate(-35)">
          <rect className="va-soft va-line" x="-22" y="-5.5" width="44" height="11" rx="5" />
          <circle className="va-soft va-line" cx="-24" cy="-7" r="7.5" />
          <circle className="va-soft va-line" cx="-24" cy="7" r="7.5" />
          <circle className="va-soft va-line" cx="24" cy="-7" r="7.5" />
          <circle className="va-soft va-line" cx="24" cy="7" r="7.5" />
          <circle className="va-acc" cx="-6" cy="0" r="1.8" />
          <circle className="va-acc" cx="3" cy="-1.5" r="1.4" />
          <circle className="va-acc" cx="10" cy="1.5" r="1.8" />
        </g>
      );
    case "muscle":
      return (
        <g transform="rotate(-28)">
          <rect className="va-line va-soft" x="-20" y="-3.5" width="40" height="7" rx="3" />
          <rect className="va-acc" x="-27" y="-12" width="9" height="24" rx="3" />
          <rect className="va-acc" x="18" y="-12" width="9" height="24" rx="3" />
          <rect className="va-soft va-line" x="-34" y="-8" width="7" height="16" rx="2.5" />
          <rect className="va-soft va-line" x="27" y="-8" width="7" height="16" rx="2.5" />
        </g>
      );
    case "sleep":
      return (
        <>
          <path className="va-soft va-line" d="M10 -26 A28 28 0 1 0 26 12 A22 22 0 0 1 10 -26 Z" />
          <path className="va-acc" d="M26 -22 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" />
          <circle className="va-acc" cx="30" cy="2" r="2" />
          <circle className="va-acc" cx="-30" cy="-22" r="1.8" />
        </>
      );
    case "pvt":
      return (
        <>
          <rect className="va-soft va-line" x="-5" y="-30" width="10" height="7" rx="2" />
          <path className="va-line" d="M16 -16 l5 -5" />
          <circle className="va-soft va-line" cx="0" cy="6" r="22" />
          <path className="va-line va-thin" d="M0 -12 V-8 M0 20 V24 M-16 6 H-12 M12 6 H16" />
          <path className="va-acc-line" d="M0 6 L9 -6" />
          <circle className="va-acc" cx="0" cy="6" r="3" />
        </>
      );
    case "eda":
      return (
        <>
          <circle className="va-soft va-line" cx="-28" cy="-14" r="5.5" />
          <circle className="va-soft va-line" cx="28" cy="-14" r="5.5" />
          <path className="va-acc-line" d="M-23 -14 Q-14 -32 -6 -14 T10 -14 T23 -14" />
          <path className="va-soft va-line" d={DROP} transform="translate(0 14) scale(.62)" />
        </>
      );
    case "igm":
      return (
        <>
          <path className="va-line" d="M-12 -28 C20 -18 20 -8 0 0 C-20 8 -20 18 12 28" />
          <path className="va-acc-line" d="M12 -28 C-20 -18 -20 -8 0 0 C20 8 20 18 -12 28" />
          <path className="va-line va-thin" d="M-3.5 -22 H3.5 M-13.5 -13 H13.5 M-9.5 -5 H9.5 M-9.5 5 H9.5 M-13.5 13 H13.5 M-3.5 22 H3.5" />
        </>
      );
    case "tcell":
      return (
        <>
          <path className="va-soft va-line" d="M0 -28 L22 -20 V2 C22 16 10 24 0 28 C-10 24 -22 16 -22 2 V-20 Z" />
          <circle className="va-acc-soft va-acc-line" cx="0" cy="-2" r="9" />
          <circle className="va-acc" cx="0" cy="-2" r="3.6" />
          <circle className="va-white" cx="-13" cy="-10" r="1.6" />
        </>
      );
    case "cytokine":
      return (
        <>
          <path className="va-line" d="M-8 -28 H8" />
          <path className="va-soft va-line" d="M-5 -28 V-8 L-23 19 A5 5 0 0 0 -18 26 H18 A5 5 0 0 0 23 19 L5 -8 V-28" />
          <path className="va-acc-fill" d="M-15 9 H15 L21 18.5 A3 3 0 0 1 18 23 H-18 A3 3 0 0 1 -21 18.5 Z" />
          <circle className="va-white" cx="-6" cy="2" r="2.4" />
          <circle className="va-acc" cx="4" cy="-4" r="1.8" />
          <circle className="va-white" cx="8" cy="-16" r="1.4" />
        </>
      );
    case "virus":
      return (
        <>
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i * 36 * Math.PI) / 180;
            const x1 = Math.cos(a) * 15;
            const y1 = Math.sin(a) * 15;
            const x2 = Math.cos(a) * 25;
            const y2 = Math.sin(a) * 25;
            return (
              <g key={i}>
                <line className="va-line" x1={x1.toFixed(1)} y1={y1.toFixed(1)} x2={x2.toFixed(1)} y2={y2.toFixed(1)} />
                <circle className="va-acc" cx={x2.toFixed(1)} cy={y2.toFixed(1)} r="3" />
              </g>
            );
          })}
          <circle className="va-soft va-line" cx="0" cy="0" r="15" />
          <circle className="va-acc" cx="-4" cy="-3" r="3" />
          <circle className="va-white" cx="5" cy="4" r="2" />
        </>
      );
    case "brain":
      return (
        <>
          <path className="va-soft va-line" d="M-2 -26 C-16 -30 -28 -20 -26 -8 C-34 -4 -32 10 -24 12 C-24 22 -12 28 -2 24 Z" />
          <path className="va-soft va-line" d="M2 -26 C16 -30 28 -20 26 -8 C34 -4 32 10 24 12 C24 22 12 28 2 24 Z" />
          <path className="va-acc-line va-thin" d="M-16 -12 C-9 -12 -9 -3 -16 -3 M16 -12 C9 -12 9 -3 16 -3 M-14 8 C-7 8 -7 15 -14 15 M14 8 C7 8 7 15 14 15" />
          <circle className="va-acc" cx="0" cy="-8" r="2.4" />
          <circle className="va-acc" cx="0" cy="8" r="2" />
        </>
      );
    case "checklist":
      return (
        <>
          <rect className="va-soft va-line" x="-19" y="-22" width="38" height="50" rx="6" />
          <rect className="va-soft va-line" x="-8" y="-28" width="16" height="9" rx="3" />
          <path className="va-acc-line" d="M-12 -8 l3.5 3.5 6.5 -7.5 M-12 7 l3.5 3.5 6.5 -7.5" />
          <path className="va-line va-thin" d="M2 -7 H13 M2 8 H13 M-12 21 H13" />
        </>
      );
    case "sim":
      return (
        <>
          <path className="va-line va-thin" d="M-28 -14 H28 M-28 2 H28 M-28 18 H28" />
          <circle className="va-acc" cx="-10" cy="-14" r="5.5" />
          <circle className="va-white" cx="14" cy="2" r="5.5" />
          <circle className="va-acc" cx="-18" cy="18" r="5.5" />
          <path className="va-acc" d="M26 -26 l2.2 5.6 5.6 2.2 -5.6 2.2 -2.2 5.6 -2.2 -5.6 -5.6 -2.2 5.6 -2.2 Z" />
        </>
      );
    case "timeline":
      return (
        <>
          <ellipse className="va-line va-thin" cx="0" cy="0" rx="34" ry="12" transform="rotate(-20)" />
          <circle className="va-soft va-line" cx="0" cy="0" r="12" />
          <path className="va-line va-thin" d="M0 -6 V0 L5 3" />
          <circle className="va-acc" cx="29" cy="-14" r="4" />
          <circle className="va-acc" cx="-30" cy="12" r="2.2" />
          <circle className="va-white" cx="-22" cy="-22" r="1.6" />
        </>
      );
    default:
      return <path className="va-acc-line" d="M-30 0 H-14 L-8 -16 L0 16 L8 -8 L14 0 H30" />;
  }
}

export function VitalArt({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 320 88" preserveAspectRatio="xMaxYMid meet" role="presentation" focusable="false">
      <Backdrop />
      <g className="va-art" transform="translate(252 44)">
        <Illustration id={id} />
      </g>
    </svg>
  );
}
