"use client";

import { useMemo } from "react";

export type TardyState = "NOMINAL" | "ATROPHY" | "STRESS_ALERT";

export interface TardyVitals {
  exerciseMinutes: number;
  sleepEfficiency: number;
  hrvStressLevel: number;
}

export function useTardyState(vitals: TardyVitals): { tardyState: TardyState; color: string; message: string } {
  return useMemo(() => {
    if (vitals.hrvStressLevel > 80) return { tardyState: "STRESS_ALERT", color: "#f59e0b", message: "HRV stress detected. Let’s begin a calm breathing loop." };
    if (vitals.exerciseMinutes < 30) return { tardyState: "ATROPHY", color: "#94a3b8", message: "My structural integrity is fading. Let’s log a short countermeasure session." };
    if (vitals.exerciseMinutes > 90 && vitals.sleepEfficiency > 85) return { tardyState: "NOMINAL", color: "#34d399", message: "All vitals look strong. We are glowing through this orbital shift!" };
    return { tardyState: "NOMINAL", color: "#22d3ee", message: "Telemetry is stable. A little more exercise will keep us mission-ready." };
  }, [vitals.exerciseMinutes, vitals.sleepEfficiency, vitals.hrvStressLevel]);
}
