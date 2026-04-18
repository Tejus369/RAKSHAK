import { useState } from "react";
import { useLocation, Link } from "wouter";
import { ShieldCheck, Radio, History, Zap, LayoutDashboard, Menu, X, UserCircle2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "../lib/api";
import type { SOSAlert } from "@shared/types";

const navItems = [
  { path: "/", label: "Command Center", icon: LayoutDashboard },
  { path: "/contacts", label: "Emergency Contacts", icon: Radio },
  { path: "/incidents", label: "Incident History", icon: History },
  { path: "/simulate", label: "Simulator", icon: Zap },
  { path: "/profile", label: "Profile", icon: UserCircle2 },
];

export function Sidebar({ mobileOpen, setMobileOpen, onLogout, username }: { mobileOpen: boolean; setMobileOpen: (v: boolean) => void; onLogout?: () => void; username?: string }) {
  const [location] = useLocation();
  const { data: activeAlerts = [] } = useQuery<SOSAlert[]>({
    queryKey: ["sos-active"],
    queryFn: () => apiGet("/sos/active"),
    refetchInterval: 3000,
  });

  const sosActive = activeAlerts.length > 0;

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="p-5 border-b border-white/5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <ShieldCheck className="h-8 w-8 text-cyan" />
              {sosActive && (
                <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-crimson animate-pulse-fast" />
              )}
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-widest text-white">RAKSHAK</h1>
              <p className="text-[0.55rem] tracking-[0.2em] text-muted uppercase">Guardian System</p>
            </div>
          </div>
          {/* Mobile close button */}
          <button className="lg:hidden text-muted hover:text-white p-1" onClick={() => setMobileOpen(false)}>
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 space-y-0.5">
        {navItems.map(({ path, label, icon: Icon }) => (
          <Link key={path} href={path}>
            <a
              className={`nav-link ${location === path ? "active" : ""}`}
              onClick={() => setMobileOpen(false)}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </a>
          </Link>
        ))}
      </nav>

      {/* System Status & User */}
      <div className="p-4 border-t border-white/5 space-y-4">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${sosActive ? "bg-crimson animate-pulse-fast" : "bg-cyan animate-pulse"}`} />
          <span className="text-[0.6rem] tracking-widest uppercase text-muted">
            System Status — {sosActive ? "SOS ACTIVE" : "Online"}
          </span>
        </div>
        {sosActive && (
          <div className="text-[0.55rem] tracking-widest text-crimson uppercase animate-pulse-fast">
            {activeAlerts.length} Active Alert{activeAlerts.length > 1 ? "s" : ""}
          </div>
        )}

        {/* User Profile */}
        <div className="pt-4 border-t border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-cyan/10 border border-cyan/30 flex items-center justify-center">
              <span className="text-[0.5rem] font-bold text-cyan">{username?.substring(0, 2).toUpperCase() || "AG"}</span>
            </div>
            <span className="text-xs font-bold tracking-widest text-white">{username || "AGENT_01"}</span>
          </div>
          {onLogout && (
            <button 
              onClick={onLogout}
              className="text-[0.6rem] tracking-widest text-muted hover:text-crimson uppercase transition-colors"
            >
              Logout
            </button>
          )}
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-64 bg-midnight border-r border-white/5 flex-col z-40">
        {sidebarContent}
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile drawer */}
      <aside className={`lg:hidden fixed left-0 top-0 h-full w-72 bg-midnight border-r border-white/5 flex flex-col z-50 transition-transform duration-300 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        {sidebarContent}
      </aside>
    </>
  );
}

export function MobileHeader({ onMenuClick }: { onMenuClick: () => void }) {
  const { data: activeAlerts = [] } = useQuery<SOSAlert[]>({
    queryKey: ["sos-active"],
    queryFn: () => apiGet("/sos/active"),
    refetchInterval: 3000,
  });
  const sosActive = activeAlerts.length > 0;

  return (
    <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-midnight/95 backdrop-blur-md border-b border-white/5">
      <button onClick={onMenuClick} className="text-muted hover:text-white p-1">
        <Menu className="h-5 w-5" />
      </button>
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-cyan" />
        <span className="text-xs font-bold tracking-widest text-white">RAKSHAK</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className={`h-2 w-2 rounded-full ${sosActive ? "bg-crimson animate-pulse-fast" : "bg-cyan animate-pulse"}`} />
        <span className="text-[0.5rem] tracking-widest text-muted uppercase">{sosActive ? "SOS" : "OK"}</span>
      </div>
    </header>
  );
}
