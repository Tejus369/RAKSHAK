import { useState, useEffect } from "react";
import type { SensorData } from "@shared/types";
import { Badge } from "./ui/badge";
import { Gauge, Activity, MapPin } from "lucide-react";

interface Props {
  sensors: SensorData;
  speedLimitKmh?: number;
}

function gForceColor(g: number): string {
  if (g > 4) return "text-crimson";
  if (g > 2) return "text-yellow-400";
  return "text-cyan";
}

export function TelemetryFeed({ sensors, speedLimitKmh = 80 }: Props) {
  const [address, setAddress] = useState<string>("Locating...");

  const isOverspeeding = sensors.speed > speedLimitKmh;

  useEffect(() => {
    if (!sensors.latitude || !sensors.longitude) {
      setAddress("No GPS Lock");
      return;
    }

    const fetchAddress = async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&lat=${sensors.latitude}&lon=${sensors.longitude}&zoom=18&addressdetails=1`,
          { headers: { "User-Agent": "Rakshak-Emergency-App" } }
        );
        const data = await response.json();
        // Extract a shorter, more readable address if possible
        const addr = data.address;
        const shortAddr = addr 
          ? `${addr.road || addr.suburb || ""}, ${addr.city || addr.town || addr.village || ""}`.replace(/^, /, "")
          : data.display_name;
        
        setAddress(shortAddr || "Address Found");
      } catch (err) {
        setAddress("Address Unavailable");
      }
    };

    // Debounce to prevent excessive API calls while moving
    const timer = setTimeout(fetchAddress, 2000);
    return () => clearTimeout(timer);
  }, [Math.round((sensors.latitude || 0) * 1000), Math.round((sensors.longitude || 0) * 1000)]);

  return (
    <div className="space-y-4">
      {/* Badges */}
      <div className="flex items-center gap-2 flex-wrap">
        {sensors.usingRealSensors && (
          <Badge variant="success">Real Sensor</Badge>
        )}
        <Badge variant="live">Live</Badge>
        {sensors.gpsAvailable && <Badge variant="success">GPS Lock</Badge>}
        {sensors.motionAvailable && <Badge variant="success">Accel Active</Badge>}
      </div>

      {/* Telemetry Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* G-Force */}
        <div className="rounded-lg bg-midnight border border-white/5 p-3">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="h-3 w-3 text-cyan" />
            <span className="text-[0.55rem] tracking-widest uppercase text-muted">G-Force</span>
          </div>
          <div className={`text-xl font-bold tabular-nums ${gForceColor(sensors.gForce)}`}>
            {sensors.gForce.toFixed(2)}
            <span className="text-xs text-muted ml-1">G</span>
          </div>
        </div>

        {/* Speed */}
        <div className={`rounded-lg border p-3 transition-colors ${isOverspeeding ? 'bg-crimson/20 border-crimson animate-pulse-fast' : 'bg-midnight border-white/5'}`}>
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Gauge className={`h-3 w-3 ${isOverspeeding ? 'text-crimson' : 'text-cyan'}`} />
              <span className={`text-[0.55rem] tracking-widest uppercase ${isOverspeeding ? 'text-crimson font-bold' : 'text-muted'}`}>Speed</span>
            </div>
            {isOverspeeding && (
              <span className="text-[0.4rem] tracking-widest uppercase text-crimson font-bold bg-crimson/20 px-1 rounded">LIMIT {speedLimitKmh}</span>
            )}
          </div>
          <div className={`text-xl font-bold tabular-nums ${isOverspeeding ? 'text-white' : 'text-cyan'}`}>
            {Math.max(0, sensors.speed).toFixed(1)}
            <span className={`text-xs ml-1 ${isOverspeeding ? 'text-white/80' : 'text-muted'}`}>km/h</span>
          </div>
        </div>

        {/* Location */}
        <div className="rounded-lg bg-midnight border border-white/5 p-3 overflow-hidden">
          <div className="flex items-center gap-2 mb-1">
            <MapPin className="h-3 w-3 text-cyan" />
            <span className="text-[0.55rem] tracking-widest uppercase text-muted">Location</span>
          </div>
          <div className="text-[0.6rem] font-bold text-white/90 leading-tight line-clamp-2 uppercase">
            {address}
          </div>
          <div className="text-[0.45rem] text-muted mt-1 tabular-nums">
            {sensors.latitude?.toFixed(4)}, {sensors.longitude?.toFixed(4)}
          </div>
        </div>
      </div>
    </div>
  );
}
