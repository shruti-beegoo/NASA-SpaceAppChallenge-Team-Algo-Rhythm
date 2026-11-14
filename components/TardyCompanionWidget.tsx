"use client";

import { useState } from "react";
import { Activity, Dumbbell, Moon, Sparkles } from "lucide-react";
import TardyModel from "@/components/TardyModel";
import { useTardyState, type TardyVitals } from "@/hooks/useTardyState";

export default function TardyCompanionWidget() {
  const [vitals, setVitals] = useState<TardyVitals>({ exerciseMinutes: 72, sleepEfficiency: 88, hrvStressLevel: 24 });
  const { tardyState, color, message } = useTardyState(vitals);
  const feed = () => setVitals((current) => ({ ...current, exerciseMinutes: Math.min(120, current.exerciseMinutes + 15), hrvStressLevel: Math.max(18, current.hrvStressLevel - 8) }));
  return (
    <section className="tardy-widget" aria-labelledby="tardy-title" style={{ ["--tardy-color" as string]: color }}>
      <div className="tardy-widget-heading"><div><p className="eyebrow"><Sparkles size={14} /> DIGITAL EXTREMOPHILE</p><h2 id="tardy-title">Holographic Tardy</h2></div><span className="tardy-state-badge">{tardyState.replace("_", " ")}</span></div>
      <div className="tardy-chat">“{message}”</div>
      <div className="tardy-stage"><TardyModel tardyState={tardyState} color={color} /><div className="tardy-orbit" /></div>
      <div className="tardy-telemetry"><span><Dumbbell size={13} /> {vitals.exerciseMinutes}/120 min</span><span><Moon size={13} /> {vitals.sleepEfficiency}% sleep</span><span><Activity size={13} /> HRV stress {vitals.hrvStressLevel}</span></div>
      <button type="button" className="tardy-feed-button" onClick={feed}><Dumbbell size={16} /> Feed · log 15m exercise</button>
    </section>
  );
}
