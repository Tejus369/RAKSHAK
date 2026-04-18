import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../lib/api";
import { useSensors } from "../hooks/useSensors";
import { SOSButton } from "../components/SOSButton";
import { StatCard } from "../components/StatCard";
import { TelemetryFeed } from "../components/TelemetryFeed";
import { LiveMap } from "../components/LiveMap";
import { Card, CardHeader, CardTitle, CardContent } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { ShieldCheck, Shield, AlertTriangle, Calendar, Radio, MapPin, ExternalLink } from "lucide-react";
import type { DashboardSummary, SOSAlert } from "@shared/types";

export default function CommandCenter({ username }: { username?: string }) {
  const sensors = useSensors();

  const { data: summary } = useQuery<DashboardSummary>({
    queryKey: ["dashboard"],
    queryFn: () => apiGet("/dashboard/summary"),
    refetchInterval: 5000,
  });

  const { data: activeAlerts = [] } = useQuery<SOSAlert[]>({
    queryKey: ["sos-active"],
    queryFn: () => apiGet("/sos/active"),
    refetchInterval: 3000,
  });

  const severityColor: Record<string, string> = {
    critical: "text-crimson",
    high: "text-orange-400",
    medium: "text-yellow-400",
    low: "text-emerald-400",
  };

  const severityBadge: Record<string, "destructive" | "warning" | "success" | "outline"> = {
    critical: "destructive",
    high: "warning",
    medium: "warning",
    low: "success",
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-6 w-6 text-cyan" />
          <div>
            <h1 className="text-base sm:text-lg font-bold tracking-widest uppercase text-white">
              Command Center {username && <span className="text-cyan ml-2">— {username}</span>}
            </h1>
            <p className="text-[0.6rem] tracking-widest text-muted uppercase">Real-time monitoring dashboard</p>
          </div>
        </div>
        <SOSButton />
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Shield}
          label="Protection"
          value={summary?.protectionStatus ? "ACTIVE" : "INACTIVE"}
          accent={summary?.protectionStatus ? "emerald" : "crimson"}
        />
        <StatCard
          icon={AlertTriangle}
          label="Total Incidents"
          value={summary?.totalIncidents ?? 0}
          accent="yellow"
        />
        <StatCard
          icon={Calendar}
          label="This Week"
          value={summary?.incidentsThisWeek ?? 0}
        />
        <StatCard
          icon={Radio}
          label="Active SOS"
          value={summary?.activeSosAlerts ?? 0}
          accent={summary?.activeSosAlerts ? "crimson" : "cyan"}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column (Telemetry & Map) - 2/3 */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Live Telemetry Feed</CardTitle>
            </CardHeader>
            <CardContent>
              <TelemetryFeed sensors={sensors} speedLimitKmh={summary?.speedLimitKmh} />

              {/* Active SOS Alert Bar */}
              {activeAlerts.map((alert) => (
                <div key={alert.id} className="mt-4 rounded-lg border border-crimson/30 bg-crimson/10 p-3 animate-pulse-fast">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-crimson" />
                      <span className="text-xs font-bold tracking-widest uppercase text-crimson">
                        SOS Active — {alert.type}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[0.6rem] tracking-widest text-muted">
                        {alert.contactsNotified} contacts notified
                      </span>
                      {alert.mapsLink && (
                        <a href={alert.mapsLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[0.6rem] text-cyan hover:underline tracking-widest">
                          <ExternalLink className="h-3 w-3" />
                          View Location
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Live Map */}
          <Card className="h-[400px]">
            <CardHeader className="py-3 border-b border-white/5">
              <CardTitle className="text-sm">Live GPS Tracking</CardTitle>
            </CardHeader>
            <CardContent className="h-[calc(100%-45px)] p-0">
              <LiveMap latitude={sensors.latitude} longitude={sensors.longitude} />
            </CardContent>
          </Card>
        </div>

        {/* Recent Incidents - 1/3 */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Incidents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(summary?.recentIncidents ?? []).map((incident) => (
                <div key={incident.id} className="rounded-lg bg-midnight border border-white/5 p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold tracking-widest uppercase text-white">{incident.type}</span>
                    <Badge variant={severityBadge[incident.severity] ?? "outline"}>
                      {incident.severity}
                    </Badge>
                  </div>
                  <div className="text-[0.55rem] tracking-widest text-muted">
                    {new Date(incident.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    {" "}
                    {new Date(incident.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    {incident.sosTriggered && (
                      <Badge variant="destructive">SOS Sent</Badge>
                    )}
                    {incident.mapsLink && (
                      <a href={incident.mapsLink} target="_blank" rel="noopener noreferrer">
                        <MapPin className="h-3 w-3 text-cyan hover:text-white transition-colors" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
              {(!summary?.recentIncidents || summary.recentIncidents.length === 0) && (
                <p className="text-[0.65rem] tracking-widest text-muted text-center py-4">No incidents recorded</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
