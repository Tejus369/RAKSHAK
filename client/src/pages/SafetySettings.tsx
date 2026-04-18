import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPut } from "../lib/api";
import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Switch } from "../components/ui/switch";
import { Settings as SettingsIcon, Shield, Gauge, Timer, Save, ShieldCheck } from "lucide-react";
import type { Settings } from "@shared/types";

export default function SafetySettings() {
  const queryClient = useQueryClient();
  const { data: settings } = useQuery<Settings>({
    queryKey: ["settings"],
    queryFn: () => apiGet("/settings"),
  });

  const [form, setForm] = useState<Partial<Settings>>({});
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const mutation = useMutation({
    mutationFn: (data: Partial<Settings>) => apiPut<Settings>("/settings", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
  });

  const handleSave = () => {
    const { id, ...data } = form as Settings;
    mutation.mutate(data);
  };

  if (!settings) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <SettingsIcon className="h-6 w-6 text-cyan" />
        <div>
          <h1 className="text-lg font-bold tracking-widest uppercase text-white">Safety Settings</h1>
          <p className="text-[0.6rem] tracking-widest text-muted uppercase">Configure tactical response parameters</p>
        </div>
      </div>

      <Card className={form.protectionActive ? "border-cyan/20" : "border-crimson/20"}>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <ShieldCheck className={`h-5 w-5 ${form.protectionActive ? "text-cyan" : "text-crimson"}`} />
              <div>
                <h3 className="text-sm font-bold tracking-widest uppercase text-white">Global Protection</h3>
                <p className="text-[0.55rem] tracking-widest text-muted uppercase">
                  {form.protectionActive ? "All systems armed" : "Protection disabled"}
                </p>
              </div>
            </div>
            <Switch checked={form.protectionActive ?? true} onCheckedChange={(c) => setForm({ ...form, protectionActive: c })} />
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><div className="flex items-center justify-between"><div className="flex items-center gap-2"><Shield className="h-4 w-4 text-cyan" /><CardTitle>Crash Detection</CardTitle></div><Switch checked={form.crashDetectionEnabled ?? true} onCheckedChange={(c) => setForm({ ...form, crashDetectionEnabled: c })} /></div></CardHeader>
          <CardContent><Label>G-Force Threshold</Label><div className="flex items-center gap-2 mt-1"><Input type="number" step="0.5" min="1" max="20" value={form.crashGforceThreshold ?? 6.5} onChange={(e) => setForm({ ...form, crashGforceThreshold: parseFloat(e.target.value) })} className="w-24" /><span className="text-xs text-muted">G</span></div></CardContent>
        </Card>

        <Card>
          <CardHeader><div className="flex items-center justify-between"><div className="flex items-center gap-2"><Gauge className="h-4 w-4 text-cyan" /><CardTitle>Overspeeding</CardTitle></div><Switch checked={form.overSpeedEnabled ?? true} onCheckedChange={(c) => setForm({ ...form, overSpeedEnabled: c })} /></div></CardHeader>
          <CardContent><Label>Speed Limit</Label><div className="flex items-center gap-2 mt-1"><Input type="number" step="5" min="10" max="300" value={form.speedLimitKmh ?? 80} onChange={(e) => setForm({ ...form, speedLimitKmh: parseInt(e.target.value) })} className="w-24" /><span className="text-xs text-muted">km/h</span></div></CardContent>
        </Card>

        <Card>
          <CardHeader><div className="flex items-center gap-2"><Timer className="h-4 w-4 text-cyan" /><CardTitle>SOS Config</CardTitle></div></CardHeader>
          <CardContent><Label>Auto-SOS Countdown</Label><div className="flex items-center gap-2 mt-1"><Input type="number" step="5" min="5" max="120" value={form.autoSosDelaySeconds ?? 30} onChange={(e) => setForm({ ...form, autoSosDelaySeconds: parseInt(e.target.value) })} className="w-24" /><span className="text-xs text-muted">sec</span></div></CardContent>
        </Card>
      </div>

      <Button onClick={handleSave} disabled={mutation.isPending}>
        <Save className="h-4 w-4 mr-2" />
        {saved ? "Saved" : "Save Configuration"}
      </Button>
    </div>
  );
}
