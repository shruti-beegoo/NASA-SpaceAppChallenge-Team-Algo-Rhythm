"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock3, Radio, Send, ShieldCheck, WifiOff, X } from "lucide-react";

type CommsMode = "connected" | "delayed" | "offline";
type Transmission = { id: number; message: string; priority: "ROUTINE" | "HIGH"; remainingSeconds: number; status: "queued" | "transmitting" | "delivered" };

const modes: { id: CommsMode; label: string; detail: string; latencySeconds: number }[] = [
  { id: "connected", label: "Direct Earth", detail: "Uplink available", latencySeconds: 0 },
  { id: "delayed", label: "Mars transit", detail: "20 min one-way delay", latencySeconds: 1200 },
  { id: "offline", label: "Solar conjunction", detail: "Blackout · autonomous mode", latencySeconds: 0 },
];

function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remainder = (seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainder}`;
}

export function GroundCommsPanel() {
  const [mode, setMode] = useState<CommsMode>("delayed");
  const [message, setMessage] = useState("Maya Khan health check: cardiovascular readings within personal range.");
  const [priority, setPriority] = useState<"ROUTINE" | "HIGH">("ROUTINE");
  const [transmissions, setTransmissions] = useState<Transmission[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const stored = window.localStorage.getItem("astrapulse-ground-transmissions");
      return stored ? (JSON.parse(stored) as Transmission[]) : [];
    } catch {
      return [];
    }
  });
  const [notice, setNotice] = useState<string | null>(null);
  const currentMode = useMemo(() => modes.find((item) => item.id === mode)!, [mode]);

  useEffect(() => {
    window.localStorage.setItem("astrapulse-ground-transmissions", JSON.stringify(transmissions));
  }, [transmissions]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setTransmissions((items) => items.map((item) => {
        if (item.status !== "transmitting" || item.remainingSeconds <= 1) {
          return item.status === "transmitting" ? { ...item, status: "delivered", remainingSeconds: 0 } : item;
        }
        return { ...item, remainingSeconds: item.remainingSeconds - 1 };
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  function sendReport() {
    const report: Transmission = {
      id: Date.now(),
      message: message.trim() || "Crew health report submitted from onboard monitor.",
      priority,
      remainingSeconds: currentMode.latencySeconds,
      status: mode === "connected" ? "delivered" : mode === "offline" ? "queued" : "transmitting",
    };
    setTransmissions((items) => [report, ...items].slice(0, 4));
    setNotice(mode === "connected" ? "Ground Control received the report." : mode === "offline" ? "Report stored onboard. It will transmit when the link returns." : "Report entered the Deep Space Network queue.");
    window.setTimeout(() => setNotice(null), 4800);
  }

  function simulateDelivery(id: number) {
    setTransmissions((items) => items.map((item) => item.id === id ? { ...item, remainingSeconds: 0, status: "delivered" } : item));
    setNotice("Simulated Ground Control acknowledgement received.");
  }

  return (
    <section className="ground-comms-section" aria-labelledby="ground-comms-title">
      <div className="ground-comms-heading">
        <div><p className="eyebrow">DEEP SPACE NETWORK · HEALTH UPLINK</p><h2 id="ground-comms-title">Ground Control communication line</h2><p>Health reports are stored onboard first, then routed to Earth when the mission link is available.</p></div>
        <span className={`ground-comms-status ${mode}`}><i /> {mode === "connected" ? "CONNECTED" : mode === "delayed" ? "DELAYED" : "OFFLINE"}</span>
      </div>

      <div className="ground-comms-mode-row" role="group" aria-label="Communication mode">
        {modes.map((item) => <button type="button" key={item.id} className={mode === item.id ? "selected" : ""} onClick={() => setMode(item.id)}><span>{item.label}</span><small>{item.detail}</small></button>)}
      </div>

      <div className="ground-comms-body">
        <div className="ground-comms-compose">
          <div className="ground-comms-autonomy"><span>{mode === "offline" ? <WifiOff size={16} /> : <ShieldCheck size={16} />}</span><div><b>{mode === "offline" ? "Autonomous AI Medical Board active" : "Onboard medical relay ready"}</b><small>{mode === "offline" ? "Earth doctors are unreachable during this simulated blackout." : "Reports remain available locally while the uplink is delayed."}</small></div></div>
          <label className="ground-comms-label" htmlFor="ground-report">Health report</label>
          <textarea id="ground-report" value={message} onChange={(event) => setMessage(event.target.value)} rows={3} />
          <div className="ground-comms-compose-footer"><button type="button" className={`priority-toggle ${priority === "HIGH" ? "high" : ""}`} onClick={() => setPriority((value) => value === "HIGH" ? "ROUTINE" : "HIGH")}><AlertTriangle size={13} /> {priority} PRIORITY</button><button type="button" className="ground-send-button" onClick={sendReport}><Send size={14} /> Send health report</button></div>
        </div>
        <div className="ground-comms-queue">
          <div className="ground-comms-queue-heading"><span>TRANSMISSION QUEUE</span><b><Radio size={13} /> {transmissions.length} reports</b></div>
          {transmissions.length === 0 && <div className="ground-comms-empty"><Clock3 size={18} /><p>No reports in queue.<br /><small>New health reports will appear here.</small></p></div>}
          {transmissions.map((item) => <article key={item.id} className={`ground-report ${item.status}`}><div><span className={`report-priority ${item.priority.toLowerCase()}`}>{item.priority}</span><p>{item.message}</p></div><div className="ground-report-state">{item.status === "queued" && <><WifiOff size={13} /> ONBOARD</>}{item.status === "transmitting" && <><Clock3 size={13} /> {formatCountdown(item.remainingSeconds)}</>}{item.status === "delivered" && <><CheckCircle2 size={13} /> RECEIVED</>}</div>{item.status === "transmitting" && <button type="button" className="simulate-delivery" onClick={() => simulateDelivery(item.id)}>Simulate ack</button>}</article>)}
        </div>
      </div>
      {notice && <div className="ground-comms-notice" role="status"><CheckCircle2 size={15} /> {notice}<button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notice"><X size={14} /></button></div>}
      <p className="ground-comms-disclaimer">Simulation only · real deep-space medical communications require validated protocols, authenticated links, and flight-surgeon authority.</p>
    </section>
  );
}
