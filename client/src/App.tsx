import { useState, useEffect } from "react";
import { useClerk, useUser } from "@clerk/clerk-react";
import { Route, Switch } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiGet } from "./lib/api";
import { Sidebar, MobileHeader } from "./components/Sidebar";
import { CountdownOverlay } from "./components/CountdownOverlay";
import { PermissionGate } from "./components/PermissionGate";
import { useSensors } from "./hooks/useSensors";
import CommandCenter from "./pages/CommandCenter";
import EmergencyContacts from "./pages/EmergencyContacts";
import IncidentHistory from "./pages/IncidentHistory";
import Simulator from "./pages/Simulator";
import Profile from "./pages/Profile";
import ProfileSetup from "./pages/ProfileSetup";
import Auth from "./pages/Auth";
import type { SOSAlert, Settings, UserProfile } from "@shared/types";

export default function App() {
  const queryClient = useQueryClient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [permissionsGranted, setPermissionsGranted] = useState(false);
  const sensors = useSensors(permissionsGranted);
  const [autoTrigger, setAutoTrigger] = useState<SOSAlert["type"] | null>(null);
  const [inCooldown, setInCooldown] = useState(false);
  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useClerk();

  const username =
    user?.username ||
    user?.fullName ||
    user?.firstName ||
    user?.primaryEmailAddress?.emailAddress?.split("@")[0] ||
    "AGENT_01";

  const { data: activeAlerts = [] } = useQuery<SOSAlert[]>({
    queryKey: ["sos-active"],
    queryFn: () => apiGet("/sos/active"),
    refetchInterval: 3000,
    enabled: isSignedIn && permissionsGranted,
  });

  const { data: settings } = useQuery<Settings>({
    queryKey: ["settings"],
    queryFn: () => apiGet("/settings"),
    enabled: isSignedIn && permissionsGranted,
  });

  const { data: profile, isLoading: profileLoading } = useQuery<UserProfile>({
    queryKey: ["profile"],
    queryFn: () => apiGet("/profile"),
    enabled: isSignedIn,
  });

  const sosActive = activeAlerts.length > 0;

  // Global Auto-Crash Detection
  useEffect(() => {
    if (!isSignedIn || !permissionsGranted) return;
    if (autoTrigger || sosActive || inCooldown) return;

    const gThreshold = settings?.crashGforceThreshold ?? 6.5;
    const isProtectionActive = settings ? settings.protectionActive : true;
    const isCrashDetectionEnabled = settings ? settings.crashDetectionEnabled : true;

    if (isProtectionActive && isCrashDetectionEnabled) {
      if (sensors.gForce >= gThreshold) {
        setAutoTrigger("crash");
      }
    }
  }, [sensors.gForce, autoTrigger, sosActive, settings, inCooldown, isSignedIn, permissionsGranted]);

  useEffect(() => {
    if (!isSignedIn) {
      setPermissionsGranted(false);
    }
  }, [isSignedIn]);

  const handleCancelTrigger = () => {
    setAutoTrigger(null);
    setInCooldown(true);
    setTimeout(() => setInCooldown(false), 10000);
  };

  const handleLogout = async () => {
    await signOut();
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-xs tracking-widest uppercase text-muted">Loading secure session...</p>
      </div>
    );
  }

  if (!isSignedIn) {
    return <Auth />;
  }

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-xs tracking-widest uppercase text-muted">Loading profile...</p>
      </div>
    );
  }

  const needsProfileSetup = !(profile?.fullName?.trim() && profile?.mobile?.trim());

  if (needsProfileSetup) {
    return (
      <ProfileSetup
        defaultName={username}
        defaultEmail={user?.primaryEmailAddress?.emailAddress || ""}
        onComplete={() => {
          queryClient.invalidateQueries({ queryKey: ["profile"] });
        }}
      />
    );
  }

  if (!permissionsGranted) {
    return <PermissionGate onGranted={() => setPermissionsGranted(true)} />;
  }

  return (
    <div className={`flex h-screen ${sosActive ? "sos-border-active" : ""}`}>
      {autoTrigger && (
        <CountdownOverlay
          type={autoTrigger}
          latitude={sensors.latitude}
          longitude={sensors.longitude}
          gForce={sensors.gForce}
          speed={sensors.speed}
          onComplete={() => setAutoTrigger(null)}
          onCancel={handleCancelTrigger}
        />
      )}
      <Sidebar 
        mobileOpen={mobileMenuOpen} 
        setMobileOpen={setMobileMenuOpen} 
        onLogout={handleLogout}
        username={username}
      />
      <div className="flex-1 lg:ml-64 flex flex-col h-screen overflow-hidden">
        <MobileHeader onMenuClick={() => setMobileMenuOpen(true)} />
        <main className="flex-1 overflow-y-auto crt-overlay">
          <div className="p-4 lg:p-8 relative z-10">
            <Switch>
              <Route path="/">{() => <CommandCenter username={username} />}</Route>
              <Route path="/contacts" component={EmergencyContacts} />
              <Route path="/incidents" component={IncidentHistory} />
              <Route path="/simulate" component={Simulator} />
              <Route path="/profile" component={Profile} />
              <Route>
                <div className="flex items-center justify-center h-[60vh]">
                  <p className="text-sm tracking-widest text-muted uppercase">404 — Route Not Found</p>
                </div>
              </Route>
            </Switch>
          </div>
        </main>
      </div>
    </div>
  );
}
