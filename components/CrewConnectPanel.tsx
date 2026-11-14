"use client";

import { useState } from "react";
import { CircleDot, Radio, Send, ShieldCheck, UsersRound, X } from "lucide-react";

type CrewMember = { id: string; name: string; role: string; status: "online" | "away"; location: string; initials: string };
type CrewMessage = { id: number; sender: "maya" | "crew"; text: string; time: string };

const crew: CrewMember[] = [
  { id: "alex", name: "Alex Vance", role: "Mission Commander", status: "online", location: "Command module", initials: "AV" },
  { id: "amara", name: "Amara Liu", role: "Science Officer", status: "online", location: "Biolab module", initials: "AL" },
  { id: "jonah", name: "Jonah Reed", role: "EVA Specialist", status: "away", location: "Airlock prep", initials: "JR" },
];

const initialMessages: Record<string, CrewMessage[]> = {
  alex: [{ id: 1, sender: "crew", text: "Checking in on your station airlock maintenance shift. Need a hand with the pressure seals?", time: "14:35 UTC" }],
  amara: [{ id: 2, sender: "crew", text: "The immune monitoring samples are ready for the next collection window.", time: "13:58 UTC" }],
  jonah: [{ id: 3, sender: "crew", text: "I will check in after the suit inspection block.", time: "12:41 UTC" }],
};

export function CrewConnectPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [selectedId, setSelectedId] = useState("alex");
  const [connectedId, setConnectedId] = useState<string | null>("alex");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState(initialMessages);
  const selectedCrew = crew.find((member) => member.id === selectedId)!;
  const selectedMessages = messages[selectedId] ?? [];

  function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || !connectedId) return;
    setMessages((current) => ({
      ...current,
      [selectedId]: [...(current[selectedId] ?? []), { id: Date.now(), sender: "maya", text: draft.trim(), time: "Just now" }],
    }));
    setDraft("");
  }

  if (!open) return null;

  return (
    <div className="crew-connect-overlay" role="dialog" aria-modal="true" aria-labelledby="crew-connect-title">
      <button type="button" className="crew-connect-scrim" aria-label="Close crew communications" onClick={onClose} />
      <aside className="crew-connect-panel">
        <header className="crew-connect-header"><div><p className="eyebrow">ONBOARD LOCAL NETWORK</p><h2 id="crew-connect-title"><UsersRound size={19} /> Crew communications</h2><span>Instant peer-to-peer channel · no Earth latency</span></div><button type="button" className="crew-connect-close" onClick={onClose} aria-label="Close"><X size={18} /></button></header>
        <div className="crew-connect-body">
          <div className="crew-directory"><div className="crew-directory-label">AVAILABLE CREWMATES <b>{crew.filter((member) => member.status === "online").length} ONLINE</b></div>{crew.map((member) => <button type="button" key={member.id} className={`crew-directory-item ${selectedId === member.id ? "selected" : ""}`} onClick={() => { setSelectedId(member.id); setConnectedId(member.id); }}><span className="crew-directory-avatar">{member.initials}</span><span><b>{member.name}</b><small>{member.role}</small><em><i className={member.status} /> {member.status === "online" ? "Online" : "Away"} · {member.location}</em></span><Radio size={14} /></button>)}</div>
          <div className="crew-chat"><div className="crew-chat-header"><span className="crew-directory-avatar">{selectedCrew.initials}</span><div><b>{selectedCrew.name}</b><small>{connectedId === selectedId ? "Encrypted local link active" : "Select Connect to start"}</small></div><span className="crew-chat-link"><i /> {connectedId === selectedId ? "CONNECTED" : "READY"}</span></div><div className="crew-chat-feed">{selectedMessages.map((message) => <div key={message.id} className={`crew-chat-message ${message.sender}`}><p>{message.text}</p><small>{message.sender === "maya" ? "Maya Khan" : selectedCrew.name} · {message.time}</small></div>)}</div><form className="crew-chat-compose" onSubmit={sendMessage}><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={`Message ${selectedCrew.name.split(" ")[0]}...`} aria-label={`Message ${selectedCrew.name}`} /><button type="submit" aria-label="Send crew message" disabled={!connectedId}><Send size={15} /></button></form></div>
        </div>
        <footer className="crew-connect-footer"><ShieldCheck size={14} /> Local crew messages are available during Ground Control delay and solar-conjunction blackout.</footer>
      </aside>
    </div>
  );
}
