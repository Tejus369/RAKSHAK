import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost } from "../lib/api";
import { useSensors } from "../hooks/useSensors";
import { CountdownOverlay } from "../components/CountdownOverlay";
import { WaveformVisualizer } from "../components/WaveformVisualizer";
import { Card, CardHeader, CardTitle, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Zap, Car, Eye, AlertTriangle, MapPin, ExternalLink, XCircle } from "lucide-react";
import type { SOSAlert } from "@shared/types";

type SimType = "crash" | "overspeeding" | "drowsiness";

export default function Simulator() {
  const sensors = useSensors();
  const queryClient = useQueryClient();
  const [countdown, setCountdown] = useState<SimType | null>(null);
  const [simulating, setSimulating] = useState(false);

  const { data: activeAlerts = [] } = useQuery<SOSAlert[]>({
    queryKey: ["sos-active"],
    queryFn: () => apiGet("/sos/active"),
    refetchInterval: 3000,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => apiPost<SOSAlert>(`/sos/${id}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sos-active"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const sosActive = activeAlerts.length > 0;
  const mapsUrl = sensors.latitude && sensors.longitude
    ? `https://www.google.com/maps?q=${sensors.latitude},${sensors.longitude}` : null;

  const triggers: { type: SimType; label: string; value: string; icon: typeof Car }[] = [
    { type: "crash", label: "Crash Simulation", value: "8.5G Impact", icon: AlertTriangle },
    { type: "overspeeding", label: "Overspeeding", value: "95 km/h", icon: Car },
    { type: "drowsiness", label: "Drowsiness", value: "Critical", icon: Eye },
  ];

  const startSim = (type: SimType) => {
    setSimulating(true);
    setCountdown(type);
  };

  return (
    <div className="space-y-6">
      {/* Countdown Overlay */}
      {countdown && (
        <CountdownOverlay
          type={countdown}
          latitude={sensors.latitude}
          longitude={sensors.longitude}
          gForce={countdown === "crash" ? 8.5 : sensors.gForce}
          speed={countdown === "overspeeding" ? 95 : sensors.speed}
          onComplete={() => { setCountdown(null); setSimulating(false); }}
          onCancel={() => { setCountdown(null); setSimulating(false); }}
        />
      )}

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Zap className="h-6 w-6 text-cyan" />
          <div>
            <h1 className="text-lg font-bold tracking-widest uppercase text-white">Hackathon Simulator</h1>
            <p className="text-[0.6rem] tracking-widest text-muted uppercase">Trigger test scenarios for demonstration</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={sensors.gpsAvailable ? "success" : "warning"}>
            GPS {sensors.gpsAvailable ? "Active" : "Simulated"}
          </Badge>
          <Badge variant={sensors.motionAvailable ? "success" : "warning"}>
            Accel {sensors.motionAvailable ? "Active" : "Simulated"}
          </Badge>
          {mapsUrl && (
            <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1">
              <Badge variant="default"><MapPin className="h-3 w-3 mr-1" />Live Location</Badge>
            </a>
          )}
        </div>
      </div>

      {/* Active SOS Banner */}
      {sosActive && (
        <div className="rounded-xl border-2 border-crimson bg-crimson/10 p-4 animate-pulse-fast">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-crimson" />
              <div>
                <span className="text-sm font-bold tracking-widest text-crimson">SOS ACTIVE</span>
                <span className="text-xs text-muted ml-3">{activeAlerts[0]?.contactsNotified} contacts notified</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {activeAlerts[0]?.mapsLink && (
                <a href={activeAlerts[0].mapsLink} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm">
                    <ExternalLink className="h-3 w-3 mr-1" />Open Live Tracking
                  </Button>
                </a>
              )}
              <Button variant="destructive" size="sm" onClick={() => activeAlerts.forEach((a) => cancelMutation.mutate(a.id))}>
                <XCircle className="h-3 w-3 mr-1" />Resolve & Cancel SOS
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Trigger Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {triggers.map(({ type, label, value, icon: Icon }) => (
          <Card key={type} className="hover:border-cyan/20 transition-all cursor-pointer group" onClick={() => !sosActive && startSim(type)}>
            <CardContent className="p-6 text-center">
              <div className="h-14 w-14 rounded-full bg-midnight border border-white/10 flex items-center justify-center mx-auto mb-4 group-hover:border-cyan/30 transition-colors">
                <Icon className={`h-6 w-6 ${type === "crash" ? "text-crimson" : type === "overspeeding" ? "text-yellow-400" : "text-cyan"}`} />
              </div>
              <h3 className="text-xs font-bold tracking-widest uppercase text-white mb-1">{label}</h3>
              <p className="text-lg font-bold text-cyan">{value}</p>
              <Button variant="outline" size="sm" className="mt-4" disabled={sosActive}>
                Trigger
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Waveform */}
      <Card>
        <CardHeader><CardTitle>Sensor Data Stream</CardTitle></CardHeader>
        <CardContent>
          <WaveformVisualizer gForce={sensors.gForce} isSimulating={simulating} />
          <div className="flex items-center gap-4 mt-3 text-[0.55rem] tracking-widest text-muted">
            <span>G-Force: {sensors.gForce.toFixed(2)}G</span>
            <span>Speed: {Math.max(0, sensors.speed).toFixed(1)} km/h</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
