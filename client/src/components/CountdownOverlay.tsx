import { useState, useEffect, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiPost } from "../lib/api";
import { AlertTriangle, ShieldOff } from "lucide-react";
import type { SOSAlert } from "@shared/types";

interface Props {
  type: SOSAlert["type"];
  latitude: number | null;
  longitude: number | null;
  gForce: number | null;
  speed: number | null;
  onComplete: () => void;
  onCancel: () => void;
}

export function CountdownOverlay({ type, latitude, longitude, gForce, speed, onComplete, onCancel }: Props) {
  // Use 8 seconds to match the provided prototype design exactly
  const [count, setCount] = useState(8);
  const queryClient = useQueryClient();

  const triggerMutation = useMutation({
    mutationFn: () =>
      apiPost<SOSAlert>("/sos/trigger", { type, latitude, longitude, gForce, speed }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sos-active"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
      onComplete();
    },
  });

  const fireSOSRef = useCallback(() => {
    triggerMutation.mutate();
  }, [triggerMutation]);

  // Siren Alarm (Web Audio API)
  useEffect(() => {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;

    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    // Dissonant two-tone siren
    osc.type = "square";
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);

    const interval = setInterval(() => {
      if (ctx.state === "running") {
        osc.frequency.setValueAtTime(osc.frequency.value === 800 ? 1200 : 800, ctx.currentTime);
      }
    }, 400);

    osc.start();

    return () => {
      clearInterval(interval);
      try {
        osc.stop();
        ctx.close();
      } catch (e) { }
    };
  }, []);

  useEffect(() => {
    if (count <= 0) {
      fireSOSRef();
      return;
    }
    const timer = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [count, fireSOSRef]);

  const typeLabel = type === "crash" ? "CRASH DETECTED" : type === "overspeeding" ? "OVERSPEEDING DETECTED" : type === "drowsiness" ? "DROWSINESS DETECTED" : "EMERGENCY";

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-midnight/95 font-sans">
      <div className="absolute inset-0 bg-gradient-radial from-transparent to-crimson/10 animate-pulse-fast pointer-events-none" />

      {/* Alert Icon */}
      <div className="relative mb-6 mt-10">
        <div className="h-20 w-20 rounded-2xl bg-crimson/20 flex items-center justify-center border-2 border-crimson/30 animate-pulse-fast transform rotate-45">
          <AlertTriangle className="h-10 w-10 text-crimson -rotate-45" />
        </div>
      </div>

      {/* Type Label */}
      <h2 className="text-4xl sm:text-5xl font-black tracking-tighter text-white mb-4 text-center leading-none">
        {typeLabel.split(" ").map((word, i) => <div key={i}>{word}</div>)}
      </h2>

      {/* Protocol Text */}
      <p className="text-sm text-center max-w-[280px] text-white/80 mb-6">
        Automated SOS will be sent to emergency services and contacts in <span className="font-bold text-crimson">{count} seconds</span>.
      </p>

      {/* Countdown */}
      <div className="my-2">
        <span className="text-[7rem] sm:text-[9rem] tracking-tighter leading-none font-black text-white text-glow-crimson tabular-nums">
          00:0{count}
        </span>
      </div>

      {/* Telemetry */}
      <div className="flex gap-4 my-8 w-full max-w-[320px] px-4">
        <div className="flex-1 p-4 rounded-xl bg-[#1a1d24] border border-white/5">
          <div className="text-[0.65rem] font-bold tracking-widest text-muted uppercase mb-1">G-Force</div>
          <div className="text-2xl font-bold text-emerald-400">{gForce !== null ? gForce.toFixed(1) : "4.2"} G</div>
        </div>
        <div className="flex-1 p-4 rounded-xl bg-[#1a1d24] border border-white/5">
          <div className="text-[0.65rem] font-bold tracking-widest text-muted uppercase mb-1">Impact Type</div>
          <div className="text-xl font-bold text-[#ffb0b0]">LATERAL</div>
        </div>
      </div>

      {/* Cancel Button */}
      <button
        onClick={onCancel}
        className="w-full max-w-[300px] h-16 rounded-xl bg-[#c50f28] text-white font-bold text-lg hover:bg-crimson transition-all shadow-[0_0_20px_rgba(220,20,60,0.3)] mb-8"
      >
        CANCEL SOS
      </button>

      {/* Bottom lock icon */}
      <div className="flex items-center gap-2 text-[0.6rem] tracking-[0.2em] text-muted/60 mt-auto mb-8 font-mono">
        <ShieldOff className="h-3 w-3" />
        SECURE PROTOCOL RA-881
      </div>
    </div>
  );
}
