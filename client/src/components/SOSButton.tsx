import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "../lib/api";
import { useSensors } from "../hooks/useSensors";
import type { SOSAlert } from "@shared/types";
import { AlertTriangle, X } from "lucide-react";

export function SOSButton() {
  const queryClient = useQueryClient();
  const sensors = useSensors();
  const { data: activeAlerts = [] } = useQuery<SOSAlert[]>({
    queryKey: ["sos-active"],
    queryFn: () => apiGet("/sos/active"),
    refetchInterval: 3000,
  });

  const triggerMutation = useMutation({
    mutationFn: () =>
      apiPost<SOSAlert>("/sos/trigger", {
        type: "manual",
        latitude: sensors.latitude,
        longitude: sensors.longitude,
        gForce: sensors.gForce,
        speed: sensors.speed,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sos-active"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["incidents"] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => apiPost<SOSAlert>(`/sos/${id}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sos-active"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const sosActive = activeAlerts.length > 0;

  useEffect(() => {
    if (!sosActive) return;

    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    // Continuous alternating buzzer
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);

    const interval = setInterval(() => {
      if (ctx.state === "running") {
        osc.frequency.setValueAtTime(osc.frequency.value === 150 ? 250 : 150, ctx.currentTime);
      }
    }, 300);

    osc.start();

    return () => {
      clearInterval(interval);
      try {
        osc.stop();
        ctx.close();
      } catch (e) { }
    };
  }, [sosActive]);

  if (sosActive) {
    return (
      <button
        onClick={() => activeAlerts.forEach((a) => cancelMutation.mutate(a.id))}
        className="flex items-center gap-3 h-12 px-6 rounded-xl bg-crimson border-2 border-[#990000] text-white font-bold text-xs uppercase tracking-widest hover:bg-crimson/90 transition-all shadow-[0_4px_0_#990000] active:translate-y-1 active:shadow-[0_0px_0_#990000]"
      >
        <X className="h-5 w-5" />
        Cancel SOS
      </button>
    );
  }

  const handleTrigger = () => {
    triggerMutation.mutate();
  };

  return (
    <button
      onClick={handleTrigger}
      disabled={triggerMutation.isPending}
      className="relative flex items-center justify-center gap-2 h-14 px-8 rounded-2xl bg-crimson text-white font-bold text-lg uppercase tracking-widest transition-all disabled:opacity-50
                 border-2 border-crimson/80
                 shadow-[0_8px_0_#8b0000,0_15px_20px_rgba(220,20,60,0.5)] 
                 hover:brightness-110 hover:-translate-y-1 hover:shadow-[0_10px_0_#8b0000,0_20px_25px_rgba(220,20,60,0.6)]
                 active:translate-y-2 active:shadow-[0_0px_0_#8b0000,0_0px_0px_rgba(220,20,60,0)]"
    >
      <AlertTriangle className="h-5 w-5" />
      <span>SOS</span>
    </button>
  );
}
