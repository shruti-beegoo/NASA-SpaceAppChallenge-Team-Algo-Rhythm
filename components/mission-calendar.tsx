"use client";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Earth,
  Flag,
  Radio,
  Rocket,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

interface MissionCalendarProps {
  open: boolean;
  onClose: () => void;
}

type CalendarView = "week" | "month";

const MISSION_START = new Date(Date.UTC(2026, 5, 22));
const EARTH_DATE = new Date(Date.UTC(2026, 10, 10));
const MISSION_END = new Date(Date.UTC(2027, 11, 13));
const TOTAL_MISSION_DAYS = 540;
const CURRENT_MISSION_DAY = 142;
const DAYS_REMAINING = 398;
const DAY_MS = 86_400_000;

const weekdayLabels = ["S", "M", "T", "W", "T", "F", "S"];

function sameUtcDay(first: Date, second: Date) {
  return (
    first.getUTCFullYear() === second.getUTCFullYear() &&
    first.getUTCMonth() === second.getUTCMonth() &&
    first.getUTCDate() === second.getUTCDate()
  );
}

function formatDate(date: Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(date);
}

function monthCells(month: Date) {
  const year = month.getUTCFullYear();
  const monthIndex = month.getUTCMonth();
  const firstWeekday = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: Array<Date | null> = Array.from({ length: firstWeekday }, () => null);

  for (let day = 1; day <= days; day += 1) {
    cells.push(new Date(Date.UTC(year, monthIndex, day)));
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function weekCells(anchor: Date) {
  const start = new Date(anchor.getTime() - anchor.getUTCDay() * DAY_MS);
  return Array.from({ length: 7 }, (_, index) => new Date(start.getTime() + index * DAY_MS));
}

export function MissionCalendar({ open, onClose }: MissionCalendarProps) {
  const [view, setView] = useState<CalendarView>("month");
  const [visibleDate, setVisibleDate] = useState(new Date(Date.UTC(2026, 10, 1)));

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  const dates = useMemo(
    () => (view === "month" ? monthCells(visibleDate) : weekCells(visibleDate)),
    [view, visibleDate],
  );

  if (!open) return null;

  function movePeriod(direction: -1 | 1) {
    if (view === "month") {
      setVisibleDate(
        new Date(Date.UTC(visibleDate.getUTCFullYear(), visibleDate.getUTCMonth() + direction, 1)),
      );
      return;
    }
    setVisibleDate(new Date(visibleDate.getTime() + direction * 7 * DAY_MS));
  }

  const periodLabel =
    view === "month"
      ? formatDate(visibleDate, { month: "long", year: "numeric" })
      : `${formatDate(dates[0] as Date, { month: "short", day: "numeric" })} – ${formatDate(
          dates[6] as Date,
          { month: "short", day: "numeric", year: "numeric" },
        )}`;

  return (
    <div className="mission-calendar-overlay" role="dialog" aria-modal="true" aria-labelledby="mission-calendar-title">
      <button className="mission-calendar-backdrop" type="button" onClick={onClose} aria-label="Close mission calendar" />

      <section className="mission-calendar-stage">
        <div className="mission-calendar-space" aria-hidden="true" />
        <div className="mission-calendar-stars" aria-hidden="true" />

        <header className="relative z-10 flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-cyan-300/20 bg-cyan-300/10 text-cyan-300">
              <Radio size={18} />
            </span>
            <div>
              <p className="text-[9px] font-bold tracking-[0.22em] text-cyan-300">ARES III · MISSION CLOCK</p>
              <p className="mt-1 text-xs text-slate-300">Earth synchronized · UTC</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
            aria-label="Close mission calendar"
          >
            <X size={18} />
          </button>
        </header>

        <div className="relative z-10 grid min-h-0 flex-1 gap-5 overflow-y-auto p-4 sm:p-6 lg:grid-cols-[minmax(280px,0.72fr)_minmax(420px,1.28fr)] lg:p-8">
          <div className="space-y-4">
            <section className="rounded-3xl border border-white/10 bg-slate-950/45 p-5 shadow-2xl shadow-black/20 backdrop-blur-2xl sm:p-6">
              <p className="text-[9px] font-bold tracking-[0.2em] text-cyan-300">CURRENT MISSION POSITION</p>
              <div className="mt-4 flex items-end justify-between gap-4">
                <div>
                  <p className="font-serif text-5xl leading-none text-white sm:text-6xl">Day {CURRENT_MISSION_DAY}</p>
                  <p className="mt-2 text-xs text-slate-400">of {TOTAL_MISSION_DAYS} planned mission days</p>
                </div>
                <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[9px] font-bold tracking-[0.14em] text-emerald-300">
                  IN FLIGHT
                </span>
              </div>

              <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-violet-300 to-fuchsia-300" style={{ width: `${(CURRENT_MISSION_DAY / TOTAL_MISSION_DAYS) * 100}%` }} />
              </div>
              <div className="mt-2 flex justify-between text-[9px] font-medium tracking-wide text-slate-500">
                <span>LAUNCH</span>
                <span>{Math.round((CURRENT_MISSION_DAY / TOTAL_MISSION_DAYS) * 100)}% COMPLETE</span>
                <span>RETURN</span>
              </div>
            </section>

            <section className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-xl">
                <Rocket className="text-cyan-300" size={17} />
                <p className="mt-4 text-[9px] font-bold tracking-[0.14em] text-slate-500">MISSION START</p>
                <p className="mt-1 text-sm font-semibold text-white">{formatDate(MISSION_START, { month: "short", day: "numeric", year: "numeric" })}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-xl">
                <Flag className="text-fuchsia-300" size={17} />
                <p className="mt-4 text-[9px] font-bold tracking-[0.14em] text-slate-500">PLANNED RETURN</p>
                <p className="mt-1 text-sm font-semibold text-white">{formatDate(MISSION_END, { month: "short", day: "numeric", year: "numeric" })}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-xl">
                <Clock3 className="text-amber-300" size={17} />
                <p className="mt-4 text-[9px] font-bold tracking-[0.14em] text-slate-500">MISSION LENGTH</p>
                <p className="mt-1 text-sm font-semibold text-white">{TOTAL_MISSION_DAYS} days</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.055] p-4 backdrop-blur-xl">
                <Earth className="text-emerald-300" size={17} />
                <p className="mt-4 text-[9px] font-bold tracking-[0.14em] text-slate-500">EARTH DATE</p>
                <p className="mt-1 text-sm font-semibold text-white">{formatDate(EARTH_DATE, { month: "short", day: "numeric", year: "numeric" })}</p>
              </div>
            </section>

            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-xs text-slate-400 backdrop-blur-xl">
              <span className="font-semibold text-white">{DAYS_REMAINING} days remaining</span> in the planned mission window. Dates shown are demo mission data and can later be connected to mission configuration.
            </div>
          </div>

          <section className="mission-calendar-card rounded-[30px] border border-white/15 bg-slate-200/15 p-5 shadow-2xl shadow-black/30 backdrop-blur-2xl sm:p-7">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div className="inline-flex w-fit rounded-xl bg-slate-950/30 p-1 ring-1 ring-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setView("week");
                    setVisibleDate(EARTH_DATE);
                  }}
                  className={`rounded-lg px-4 py-2 text-[11px] font-bold transition ${view === "week" ? "bg-white text-slate-900 shadow" : "text-white/55 hover:text-white"}`}
                >
                  Weekly
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView("month");
                    setVisibleDate(new Date(Date.UTC(2026, 10, 1)));
                  }}
                  className={`rounded-lg px-4 py-2 text-[11px] font-bold transition ${view === "month" ? "bg-white text-slate-900 shadow" : "text-white/55 hover:text-white"}`}
                >
                  Monthly
                </button>
              </div>
              <div className="flex items-center gap-2 text-white/70">
                <CalendarDays size={18} />
                <span className="text-[10px] font-bold tracking-[0.15em]">EARTH CALENDAR</span>
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between gap-4">
              <h2 id="mission-calendar-title" className="font-serif text-3xl text-white sm:text-4xl">{periodLabel}</h2>
              <div className="flex gap-1">
                <button type="button" onClick={() => movePeriod(-1)} className="grid h-9 w-9 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white" aria-label="Previous period">
                  <ChevronLeft size={20} />
                </button>
                <button type="button" onClick={() => movePeriod(1)} className="grid h-9 w-9 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white" aria-label="Next period">
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-7 text-center">
              {weekdayLabels.map((day, index) => (
                <span key={`${day}-${index}`} className="py-2 text-[10px] font-bold text-white/40">{day}</span>
              ))}
            </div>
            <div className={`grid grid-cols-7 ${view === "month" ? "gap-y-2" : "gap-2"}`}>
              {dates.map((date, index) => {
                if (!date) return <span key={`empty-${index}`} className="aspect-square" />;
                const isEarthDate = sameUtcDay(date, EARTH_DATE);
                const isStart = sameUtcDay(date, MISSION_START);
                const isEnd = sameUtcDay(date, MISSION_END);
                const outsideMission = date < MISSION_START || date > MISSION_END;

                return (
                  <div key={date.toISOString()} className="relative grid min-h-11 place-items-center sm:min-h-14">
                    <span
                      className={`grid h-9 w-9 place-items-center rounded-full text-xs font-semibold transition sm:h-11 sm:w-11 ${
                        isEarthDate
                          ? "bg-white text-slate-900 shadow-[0_0_28px_rgba(255,255,255,0.32)]"
                          : outsideMission
                            ? "text-white/25"
                            : "text-white/75 hover:bg-white/10"
                      }`}
                    >
                      {date.getUTCDate()}
                    </span>
                    {isEarthDate && <span className="absolute -bottom-1 text-[7px] font-bold tracking-wider text-cyan-200">TODAY</span>}
                    {isStart && <span className="absolute bottom-0 h-1 w-1 rounded-full bg-cyan-300" />}
                    {isEnd && <span className="absolute bottom-0 h-1 w-1 rounded-full bg-fuchsia-300" />}
                  </div>
                );
              })}
            </div>

            <div className="mt-7 border-t border-white/15 pt-5">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[9px] font-bold tracking-[0.16em] text-white/40">SELECTED EARTH DAY</p>
                  <p className="mt-1 text-sm font-semibold text-white">Tuesday, November 10 · Mission Day 142</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setView("month");
                    setVisibleDate(new Date(Date.UTC(2026, 10, 1)));
                  }}
                  className="rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[10px] font-bold text-white transition hover:bg-white/15"
                >
                  Return to today
                </button>
              </div>
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
