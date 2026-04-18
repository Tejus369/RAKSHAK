import type { LucideIcon } from "lucide-react";

interface Props {
  icon: LucideIcon;
  label: string;
  value: string | number;
  accent?: "cyan" | "crimson" | "yellow" | "emerald";
}

const accentColors = {
  cyan: "text-cyan",
  crimson: "text-crimson",
  yellow: "text-yellow-400",
  emerald: "text-emerald-400",
};

export function StatCard({ icon: Icon, label, value, accent = "cyan" }: Props) {
  return (
    <div className="stat-card rounded-xl border border-white/5 bg-card p-5">
      <div className="flex items-center gap-3 mb-3">
        <div className={`h-9 w-9 rounded-lg bg-midnight flex items-center justify-center border border-white/5`}>
          <Icon className={`h-4 w-4 ${accentColors[accent]}`} />
        </div>
        <span className="text-[0.6rem] font-semibold tracking-widest uppercase text-muted">{label}</span>
      </div>
      <div className={`text-2xl font-bold ${accentColors[accent]}`}>{value}</div>
    </div>
  );
}
