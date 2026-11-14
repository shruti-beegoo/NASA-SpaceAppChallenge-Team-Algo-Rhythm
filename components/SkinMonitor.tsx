"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  Camera,
  Check,
  ChevronRight,
  CircleAlert,
  ImagePlus,
  LoaderCircle,
  LockKeyhole,
  MessageSquareText,
  RefreshCcw,
  ScanLine,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  isSkinAnalysis,
  OFFLINE_SKIN_FALLBACK,
  type SkinAnalysis,
  type SkinApiError,
  type SkinFollowUpResponse,
  type SkinSeverity,
} from "@/lib/skin";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const SUPPORTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const severityStyles: Record<SkinSeverity, string> = {
  Mild: "border-emerald-400/30 bg-emerald-400/10 text-emerald-400",
  Moderate: "border-amber-400/30 bg-amber-400/10 text-amber-400",
  Severe: "border-rose-500/30 bg-rose-500/10 text-rose-400",
  Critical: "border-rose-500/50 bg-rose-500/15 text-rose-400 animate-pulse",
};

interface ChatMessage {
  id: number;
  role: "astronaut" | "assistant";
  text: string;
  escalationRecommended?: boolean;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The image could not be read."));
    reader.readAsDataURL(file);
  });
}

function getBase64(dataUrl: string) {
  return dataUrl.slice(dataUrl.indexOf(",") + 1);
}

export default function SkinMonitor() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [analysis, setAnalysis] = useState<SkinAnalysis | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [usingFallback, setUsingFallback] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function selectFile(file: File) {
    setError(null);
    if (!SUPPORTED_TYPES.has(file.type)) {
      setError("Upload a JPEG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("The image is larger than the 8 MB limit.");
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setImageFile(file);
      setImageDataUrl(dataUrl);
      setPreviewUrl(dataUrl);
      setAnalysis(null);
      setUsingFallback(false);
      setMessages([]);
    } catch (fileError) {
      setError(fileError instanceof Error ? fileError.message : "The image could not be read.");
    }
  }

  function clearImage() {
    setImageFile(null);
    setImageDataUrl(null);
    setPreviewUrl(null);
    setAnalysis(null);
    setUsingFallback(false);
    setMessages([]);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function analyzeImage() {
    if (!imageFile || !imageDataUrl) return;
    setAnalyzing(true);
    setError(null);
    setAnalysis(null);
    setUsingFallback(false);

    try {
      const response = await fetch("/api/skin-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "analyze",
          imageBase64: getBase64(imageDataUrl),
          mimeType: imageFile.type,
        }),
      });

      const body: unknown = await response.json();
      if (!response.ok) {
        const apiError = body as SkinApiError;
        throw new Error(apiError.error || "Remote image review is unavailable.");
      }
      if (!isSkinAnalysis(body)) throw new Error("The analysis response was incomplete.");

      setAnalysis(body);
      setMessages([
        {
          id: Date.now(),
          role: "assistant",
          text: "Image review complete. I can clarify this triage summary, but treatment decisions remain with the crew medical lead.",
        },
      ]);
    } catch (analysisError) {
      setAnalysis(OFFLINE_SKIN_FALLBACK);
      setUsingFallback(true);
      setError(
        analysisError instanceof Error
          ? analysisError.message
          : "Remote image review is unavailable. Local contingency guidance is shown.",
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function askFollowUp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanQuestion = question.trim();
    if (!cleanQuestion || chatLoading) return;

    const astronautMessage: ChatMessage = {
      id: Date.now(),
      role: "astronaut",
      text: cleanQuestion,
    };
    setMessages((current) => [...current, astronautMessage]);
    setQuestion("");
    setChatLoading(true);

    if (!analysis || !imageFile || !imageDataUrl) {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: "I can provide general prevention guidance, but I need a skin image and scan before I can use mission context. For now, keep the area clean and dry, avoid rubbing or suspected irritants, do not scratch or apply unapproved products, and contact the crew medical lead if symptoms spread, become painful, blister, drain, or involve the eyes or mouth.",
          escalationRecommended: false,
        },
      ]);
      setChatLoading(false);
      return;
    }

    if (usingFallback) {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: `For “${cleanQuestion}”, use low-risk prevention: keep the area clean and dry, avoid rubbing or suspected suit/contact irritants, do not scratch or apply an unapproved product, and log any change at the same lighting. Escalate if it spreads quickly, becomes painful, blisters, drains, involves the eyes or mouth, or comes with fever or breathing difficulty.`,
          escalationRecommended: analysis.severity === "Severe" || analysis.severity === "Critical" || analysis.evacRequired,
        },
      ]);
      setChatLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/skin-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "followup",
          imageBase64: getBase64(imageDataUrl),
          mimeType: imageFile.type,
          question: cleanQuestion,
          priorAnalysis: analysis,
        }),
      });
      const body: unknown = await response.json();
      if (!response.ok) throw new Error((body as SkinApiError).error || "Follow-up is unavailable.");

      const followUp = body as SkinFollowUpResponse;
      if (typeof followUp.answer !== "string" || typeof followUp.escalationRecommended !== "boolean") {
        throw new Error("The follow-up response was incomplete.");
      }
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: followUp.answer,
          escalationRecommended: followUp.escalationRecommended,
        },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          text: "I could not reach the remote review service. Contact the crew medical lead and follow the official onboard checklist.",
          escalationRecommended: true,
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  return (
    <main className="skin-monitor-shell min-h-screen bg-slate-950 text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(16,185,129,0.08),transparent_28%),radial-gradient(circle_at_100%_30%,rgba(14,165,233,0.06),transparent_24%)]" />

      <header className="relative z-10 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-4 px-4 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="grid h-10 w-10 place-items-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 transition hover:border-slate-700 hover:text-white"
              aria-label="Back to cardiovascular dashboard"
            >
              <ArrowLeft size={18} />
            </Link>
            <div>
              <p className="text-[10px] font-bold tracking-[0.18em] text-emerald-400">ARES III · MEDICAL SYSTEMS</p>
              <p className="mt-1 text-sm font-semibold text-white">Dermatological Diagnostics</p>
            </div>
          </div>
          <div className="hidden items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] text-emerald-400 sm:flex">
            <LockKeyhole size={13} /> IMAGE HELD IN MEMORY ONLY
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-[1500px] px-4 py-7 sm:px-7 lg:py-10">
        <section className="mb-7 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 text-[10px] font-bold tracking-[0.2em] text-cyan-400">
              <ScanLine size={14} /> AUTONOMOUS TRIAGE UNIT
            </div>
            <h1 className="max-w-4xl text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Skin Monitoring &amp; Dermatological Triage
            </h1>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-400">
              Capture a clear image for preliminary pattern review, low-risk mitigation guidance, and red-flag escalation support.
            </p>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-5 text-amber-200 lg:max-w-md">
            <AlertTriangle className="mt-0.5 shrink-0 text-amber-400" size={16} />
            <p>This prototype cannot diagnose a condition. A crew medical lead must review treatment and mission decisions.</p>
          </div>
        </section>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
          <section className="skin-acquisition-panel rounded-2xl border border-slate-800 bg-slate-900/65 p-4 shadow-2xl shadow-black/20 backdrop-blur sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="skin-step-label"><b>01</b> TARGET REGION / IMAGE ACQUISITION</p>
                <h2 className="mt-1 text-lg font-semibold text-white">Capture affected area</h2>
              </div>
              <Camera className="text-cyan-400" size={21} />
            </div>

            {!previewUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragEnter={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(event) => event.preventDefault()}
                onDragLeave={() => setDragActive(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragActive(false);
                  const file = event.dataTransfer.files[0];
                  if (file) void selectFile(file);
                }}
                className={`skin-scan-field group flex min-h-[390px] w-full flex-col items-center justify-center rounded-2xl border border-dashed p-7 text-center transition ${
                  dragActive
                    ? "border-cyan-400 bg-cyan-400/10"
                    : "border-slate-700 bg-slate-950/55 hover:border-slate-600 hover:bg-slate-950/75"
                }`}
              >
                <span className="skin-radar" aria-hidden="true"><i /><i /><i /><b><ImagePlus size={20} /></b></span>
                <span className="text-base font-semibold text-white">Place image in scan field</span>
                <span className="mt-2 max-w-xs text-xs leading-5 text-slate-500">
                  Use even cabin lighting, keep the area in focus, and include a size reference when safe.
                </span>
                <span className="mt-5 inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-300">
                  <Upload size={14} /> Choose or capture image
                </span>
                <span className="mt-4 text-[10px] font-medium tracking-wide text-slate-600">JPEG · PNG · WEBP · MAX 8 MB</span>
              </button>
            ) : (
              <div>
                <div className="relative min-h-[390px] overflow-hidden rounded-2xl border border-slate-700 bg-black">
                  <img src={previewUrl} alt="Selected skin area preview" className="h-[390px] w-full object-contain" />
                  <button
                    type="button"
                    onClick={clearImage}
                    className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur transition hover:bg-black/80"
                    aria-label="Remove image"
                  >
                    <X size={17} />
                  </button>
                  {analyzing && (
                    <div className="absolute inset-0 overflow-hidden bg-cyan-950/25 backdrop-blur-[1px]">
                      <div className="absolute inset-x-0 top-0 h-1 bg-cyan-300 shadow-[0_0_28px_8px_rgba(34,211,238,0.65)] animate-[scan_2s_ease-in-out_infinite]" />
                      <div className="absolute inset-0 grid place-items-center">
                        <div className="rounded-2xl border border-cyan-300/30 bg-slate-950/80 px-5 py-4 text-center backdrop-blur-xl">
                          <LoaderCircle className="mx-auto animate-spin text-cyan-400" size={25} />
                          <p className="mt-3 text-xs font-bold tracking-[0.16em] text-cyan-300">ANALYZING VISIBLE PATTERN</p>
                          <p className="mt-1 text-[10px] text-slate-400">No definitive diagnosis is generated</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={analyzing}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 text-xs font-semibold text-slate-300 transition hover:border-slate-600 hover:text-white disabled:opacity-50"
                  >
                    <RefreshCcw size={15} /> Replace image
                  </button>
                  <button
                    type="button"
                    onClick={analyzeImage}
                    disabled={analyzing}
                    className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 text-xs font-bold text-slate-950 shadow-lg shadow-cyan-400/15 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {analyzing ? <LoaderCircle className="animate-spin" size={16} /> : <Sparkles size={16} />}
                    {analyzing ? "Scanning image…" : "Scan & analyze"}
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void selectFile(file);
              }}
            />

            {error && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-5 text-amber-200">
                <CircleAlert className="mt-0.5 shrink-0 text-amber-400" size={15} />
                <p>{error}</p>
              </div>
            )}
          </section>

          <div className="grid gap-5">
            <section className="skin-triage-panel rounded-2xl border border-slate-800 bg-slate-900/65 p-4 shadow-2xl shadow-black/20 backdrop-blur sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-4">
                <div>
                  <p className="skin-step-label"><b>02</b> CLINICAL INTELLIGENCE</p>
                  <h2 className="mt-1 text-lg font-semibold text-white">Triage dossier</h2>
                </div>
                {analysis && (
                  <span className={`rounded-full border px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] ${severityStyles[analysis.severity]}`}>
                    {usingFallback ? "MANUAL REVIEW" : analysis.severity.toUpperCase()}
                  </span>
                )}
              </div>

              {!analysis ? (
                <div className="grid min-h-[310px] place-items-center rounded-2xl border border-slate-800 bg-slate-950/45 p-8 text-center">
                  <div>
                    <ScanLine className="mx-auto text-slate-700" size={38} />
                    <p className="mt-4 text-sm font-semibold text-slate-400">Awaiting image scan</p>
                    <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-slate-600">
                      Structured findings, uncertainty, mitigation steps, and escalation signals will appear here.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {usingFallback && (
                    <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 text-xs leading-5 text-amber-200">
                      AI review is unavailable. The guidance below is generic contingency support, not an image interpretation or official NASA protocol.
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
                    <div>
                      <p className="text-[10px] font-bold tracking-[0.14em] text-slate-500">VISIBLE PATTERN</p>
                      <h3 className="mt-1 text-2xl font-semibold tracking-tight text-white">{analysis.condition}</h3>
                      <p className="mt-2 text-xs leading-5 text-slate-400">{analysis.suspectedCause}</p>
                    </div>
                    <div className="min-w-32 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                      <div className="flex items-end justify-between gap-3">
                        <span className="text-[9px] font-bold tracking-wider text-slate-500">PATTERN CONFIDENCE</span>
                        <strong className="text-lg text-cyan-400">{analysis.confidence}%</strong>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                        <div className="h-full rounded-full bg-cyan-400 transition-all" style={{ width: `${analysis.confidence}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-5">
                    <p className="mb-3 text-[10px] font-bold tracking-[0.14em] text-slate-500">IMMEDIATE MITIGATION CHECKLIST</p>
                    <ol className="space-y-2.5">
                      {analysis.immediateProtocols.map((protocol, index) => (
                        <li key={`${index}-${protocol}`} className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/45 p-3">
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-emerald-400/25 bg-emerald-400/10 text-[10px] font-bold text-emerald-400">
                            {index + 1}
                          </span>
                          <p className="text-xs leading-5 text-slate-300">{protocol}</p>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                    <div className="rounded-xl border border-slate-800 bg-slate-950/55 p-4">
                      <p className="flex items-center gap-2 text-[10px] font-bold tracking-[0.14em] text-slate-500">
                        <ShieldAlert size={14} className="text-amber-400" /> MONITOR &amp; ESCALATE
                      </p>
                      <p className="mt-2 text-xs leading-5 text-slate-300">{analysis.monitoringAdvice}</p>
                    </div>
                    <div className={`flex min-w-36 items-center gap-2 rounded-xl border p-4 ${analysis.evacRequired ? "border-rose-500/30 bg-rose-500/10 text-rose-400" : "border-emerald-400/20 bg-emerald-400/5 text-emerald-400"}`}>
                      {analysis.evacRequired ? <AlertTriangle size={17} /> : <Check size={17} />}
                      <span className="text-[10px] font-bold leading-4 tracking-wide">
                        EVAC REVIEW<br />{analysis.evacRequired ? "FLAGGED" : "NOT FLAGGED"}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </section>

            <section className="skin-chat-panel rounded-2xl border border-slate-800 bg-slate-900/65 p-4 shadow-2xl shadow-black/20 backdrop-blur sm:p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-xl border border-violet-400/20 bg-violet-400/10 text-violet-400">
                  <Bot size={18} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">Flight Surgeon AI follow-up</p>
                  <p className="text-[10px] text-slate-500">Context-limited · Image-linked · Non-diagnostic</p>
                </div>
              </div>

              <div className="mt-4 max-h-56 min-h-28 space-y-3 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/50 p-3">
                {messages.length === 0 ? (
                  <div className="grid min-h-20 place-items-center text-center">
                    <p className="text-xs text-slate-600">Complete an image review to unlock contextual follow-up.</p>
                  </div>
                ) : (
                  messages.map((message) => (
                    <div key={message.id} className={`flex gap-2 ${message.role === "astronaut" ? "justify-end" : "justify-start"}`}>
                      {message.role === "assistant" && <Bot className="mt-2 shrink-0 text-violet-400" size={14} />}
                      <div className={`max-w-[86%] rounded-xl px-3 py-2 text-xs leading-5 ${message.role === "astronaut" ? "bg-cyan-400 text-slate-950" : "border border-slate-800 bg-slate-900 text-slate-300"}`}>
                        {message.text}
                        {message.escalationRecommended && (
                          <span className="mt-2 block border-t border-rose-400/20 pt-2 text-[10px] font-bold text-rose-400">CREW MEDICAL REVIEW RECOMMENDED</span>
                        )}
                      </div>
                      {message.role === "astronaut" && <UserRound className="mt-2 shrink-0 text-cyan-400" size={14} />}
                    </div>
                  ))
                )}
                {chatLoading && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <LoaderCircle className="animate-spin text-violet-400" size={14} /> Reviewing image context…
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={askFollowUp} className="mt-3 flex gap-2">
                <div className="relative flex-1">
                  <MessageSquareText className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" size={15} />
                  <input
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    disabled={chatLoading}
                    maxLength={500}
                    placeholder="Ask Flight Surgeon AI about this condition…"
                    className="min-h-11 w-full rounded-xl border border-slate-800 bg-slate-950/70 py-2 pl-10 pr-3 text-xs text-white outline-none transition placeholder:text-slate-600 focus:border-violet-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!question.trim() || chatLoading}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-violet-400 text-slate-950 transition hover:bg-violet-300 disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Send follow-up question"
                >
                  <Send size={16} />
                </button>
              </form>
            </section>
          </div>
        </div>

        <section className="skin-observation-timeline" aria-label="Skin observation timeline">
          <p className="skin-step-label"><b>03</b> LONGITUDINAL RECORD</p>
          <h2>Skin observation timeline</h2>
          <div className="skin-timeline-track"><span /><span /><span /></div>
          <div className="skin-timeline-labels"><span><b>D−28</b>Baseline</span><span><b>D−12</b>Last check</span><span><b>TODAY</b>New sample</span></div>
        </section>

        <section className="skin-escalation-panel" aria-label="Flight surgeon escalation guidance">
          <p className="skin-step-label">FLIGHT SURGEON PROTOCOL / RED FLAGS</p>
          <h2>Escalate — do not wait for AI review</h2>
          <p>Rapid spread, severe pain, fever, blistering, or systemic symptoms require direct medical assessment.</p>
          <strong>Urgent symptoms require direct crew medical assessment.</strong>
        </section>

        <footer className="mt-6 flex flex-col justify-between gap-3 border-t border-slate-800/70 pt-5 text-[10px] leading-5 text-slate-600 sm:flex-row">
          <p>Images are processed in memory for this request and are not stored by this prototype.</p>
          <Link href="/dashboard" className="inline-flex items-center gap-1 font-semibold text-slate-400 hover:text-white">
            Return to cardiovascular overview <ChevronRight size={13} />
          </Link>
        </footer>
      </div>
    </main>
  );
}
