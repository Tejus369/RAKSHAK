import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../lib/api";
import { Badge } from "../components/ui/badge";
import { History, MapPin, ExternalLink } from "lucide-react";
import type { Incident } from "@shared/types";

export default function IncidentHistory() {
  const { data: incidents = [] } = useQuery<Incident[]>({
    queryKey: ["incidents"],
    queryFn: () => apiGet("/incidents"),
  });

  const severityBadge: Record<string, "destructive" | "warning" | "success" | "outline"> = {
    critical: "destructive",
    high: "warning",
    medium: "warning",
    low: "success",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <History className="h-6 w-6 text-cyan" />
        <div>
          <h1 className="text-lg font-bold tracking-widest uppercase text-white">Incident History</h1>
          <p className="text-[0.6rem] tracking-widest text-muted uppercase">Complete log of all detected incidents</p>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-white/5 bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left px-5 py-3 text-[0.6rem] font-bold tracking-widest uppercase text-muted">Date/Time</th>
                <th className="text-left px-5 py-3 text-[0.6rem] font-bold tracking-widest uppercase text-muted">Severity</th>
                <th className="text-left px-5 py-3 text-[0.6rem] font-bold tracking-widest uppercase text-muted">Telemetry</th>
                <th className="text-left px-5 py-3 text-[0.6rem] font-bold tracking-widest uppercase text-muted">SOS</th>
                <th className="text-left px-5 py-3 text-[0.6rem] font-bold tracking-widest uppercase text-muted">Location</th>
              </tr>
            </thead>
            <tbody>
              {incidents.map((incident) => (
                <tr key={incident.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                  <td className="px-5 py-3">
                    <div className="text-xs text-white tabular-nums">
                      {new Date(incident.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </div>
                    <div className="text-[0.6rem] text-muted tabular-nums">
                      {new Date(incident.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <Badge variant={severityBadge[incident.severity] ?? "outline"}>{incident.severity}</Badge>
                  </td>
                  <td className="px-5 py-3">
                    <div className="text-[0.65rem] text-white/80 tabular-nums">
                      {incident.gForce !== null && <span>{incident.gForce.toFixed(1)}G</span>}
                      {incident.gForce !== null && incident.speed !== null && <span className="text-muted mx-1">/</span>}
                      {incident.speed !== null && <span>{incident.speed.toFixed(0)} km/h</span>}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {incident.sosTriggered ? (
                      <Badge variant="destructive">Triggered</Badge>
                    ) : (
                      <span className="text-[0.6rem] tracking-widest text-muted">---</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {incident.mapsLink ? (
                      <a href={incident.mapsLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-cyan hover:text-white transition-colors">
                        <MapPin className="h-3.5 w-3.5" />
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-[0.6rem] text-muted">---</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {incidents.length === 0 && (
          <div className="text-center py-16">
            <p className="text-sm tracking-widest text-muted uppercase">No incidents recorded</p>
          </div>
        )}
      </div>
    </div>
  );
}
