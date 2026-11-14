"use client";

import { useEffect, useRef, useState } from "react";
import { CirclePause, CirclePlay, Music2, Radio, Volume2, Waves, Wind } from "lucide-react";
import { MOON_PRESETS, MoonMixer, type MoonLayer, type MoonMix } from "@/lib/innerstellar-audio";
import { recordCare } from "@/lib/companion";

const LAYERS: { id: MoonLayer; label: string; hint: string; icon: typeof Wind }[] = [
  { id: "wind", label: "Wind", hint: "slow gusts across the hull", icon: Wind },
  { id: "static", label: "Soft static", hint: "hiss and a little crackle", icon: Waves },
  { id: "radio", label: "Distant radio", hint: "faint signals, far away", icon: Radio },
  { id: "lofi", label: "Lo-fi drift", hint: "warm chords, lazy beat", icon: Music2 },
];

export function TuneMoon({ preset }: { preset?: string }) {
  const mixer = useRef<MoonMixer | null>(null);
  const moonRef = useRef<HTMLDivElement | null>(null);
  const [mix, setMix] = useState<MoonMix>(MOON_PRESETS[preset && MOON_PRESETS[preset] ? preset : "hush"].mix);
  const [volume, setVolume] = useState(0.75);
  const [playing, setPlaying] = useState(false);
  const [supported, setSupported] = useState(true);
  const recorded = useRef(false);

  useEffect(() => {
    setSupported(MoonMixer.supported());
    return () => { void mixer.current?.stop(); mixer.current = null; };
  }, []);

  useEffect(() => { mixer.current?.setMix(mix); }, [mix]);
  useEffect(() => { mixer.current?.setVolume(volume); }, [volume]);

  // Let the moon breathe with the sound.
  useEffect(() => {
    if (!playing) { moonRef.current?.style.setProperty("--pulse", "0"); return; }
    let frame = 0;
    let smooth = 0;
    const tick = () => {
      const level = mixer.current?.level() ?? 0;
      smooth = smooth * 0.85 + level * 0.15;
      moonRef.current?.style.setProperty("--pulse", smooth.toFixed(3));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  async function toggle() {
    if (playing) {
      await mixer.current?.stop();
      mixer.current = null;
      setPlaying(false);
      return;
    }
    const next = new MoonMixer();
    mixer.current = next;
    await next.start(mix, volume);
    setPlaying(true);
    if (!recorded.current) { recorded.current = true; recordCare("innerstellar:moon"); }
  }

  const style = {
    ["--wind" as string]: mix.wind,
    ["--static" as string]: mix.static,
    ["--radio" as string]: mix.radio,
    ["--lofi" as string]: mix.lofi,
  };

  return (
    <div className="exp exp-moon">
      <div className="moon-stage">
        <div ref={moonRef} className={`moon ${playing ? "is-playing" : ""}`} style={style} aria-hidden="true">
          <span className="moon-ring r1" /><span className="moon-ring r2" /><span className="moon-ring r3" />
          <span className="moon-haze" />
          <span className="moon-body"><i className="crater c1" /><i className="crater c2" /><i className="crater c3" /><i className="crater c4" /><span className="moon-grain" /></span>
        </div>
        <button type="button" className="moon-play" onClick={toggle} disabled={!supported}>
          {playing ? <CirclePause size={20} /> : <CirclePlay size={20} />} {playing ? "Pause the moon" : "Play the moon"}
        </button>
        {!supported && <small className="exp-note">Sound isn't available in this browser.</small>}
      </div>

      <div className="moon-controls">
        <div className="moon-presets" role="group" aria-label="Presets">
          {Object.entries(MOON_PRESETS).map(([id, item]) => (
            <button key={id} type="button" onClick={() => setMix(item.mix)} className={JSON.stringify(item.mix) === JSON.stringify(mix) ? "active" : ""}>{item.label}</button>
          ))}
        </div>
        {LAYERS.map((layer) => {
          const Icon = layer.icon;
          return (
            <label key={layer.id} className="moon-slider" data-layer={layer.id}>
              <span><Icon size={15} /><b>{layer.label}</b><small>{layer.hint}</small></span>
              <input type="range" min={0} max={100} value={Math.round(mix[layer.id] * 100)} onChange={(event) => setMix((current) => ({ ...current, [layer.id]: Number(event.target.value) / 100 }))} style={{ ["--fill" as string]: `${mix[layer.id] * 100}%` }} />
            </label>
          );
        })}
        <label className="moon-slider moon-volume">
          <span><Volume2 size={15} /><b>Volume</b></span>
          <input type="range" min={0} max={100} value={Math.round(volume * 100)} onChange={(event) => setVolume(Number(event.target.value) / 100)} style={{ ["--fill" as string]: `${volume * 100}%` }} />
        </label>
        <p className="exp-note">Slide until the mix feels comfortable. Everything is generated on board, so it works offline. Headphones recommended.</p>
      </div>
    </div>
  );
}
