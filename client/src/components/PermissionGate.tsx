import { useMemo, useState } from "react";
import { ShieldAlert, CheckCircle2, XCircle, Compass, Activity, RotateCw } from "lucide-react";
import { Card, CardContent } from "./ui/card";
import { Button } from "./ui/button";

type PermissionStatus = "pending" | "granted" | "denied" | "unsupported";

type PermissionMap = {
  gps: PermissionStatus;
  accelerometer: PermissionStatus;
  gyroscope: PermissionStatus;
};

const INITIAL_STATUS: PermissionMap = {
  gps: "pending",
  accelerometer: "pending",
  gyroscope: "pending",
};

function StatusRow(props: { label: string; icon: React.ComponentType<{ className?: string }>; status: PermissionStatus }) {
  const { label, icon: Icon, status } = props;

  const statusMeta =
    status === "granted"
      ? { text: "Granted", className: "text-emerald-400", IconComp: CheckCircle2 }
      : status === "denied"
        ? { text: "Denied", className: "text-crimson", IconComp: XCircle }
        : status === "unsupported"
          ? { text: "Unsupported", className: "text-yellow-300", IconComp: ShieldAlert }
          : { text: "Pending", className: "text-muted", IconComp: ShieldAlert };

  return (
    <div className="flex items-center justify-between rounded-lg border border-white/10 bg-black/40 px-4 py-3">
      <div className="flex items-center gap-3">
        <Icon className="h-5 w-5 text-cyan" />
        <span className="text-sm tracking-wide text-white">{label}</span>
      </div>
      <div className={`flex items-center gap-2 text-xs font-bold uppercase tracking-widest ${statusMeta.className}`}>
        <statusMeta.IconComp className="h-4 w-4" />
        <span>{statusMeta.text}</span>
      </div>
    </div>
  );
}

async function waitForSingleEvent(eventName: "devicemotion" | "deviceorientation", timeoutMs = 2000): Promise<boolean> {
  return new Promise((resolve) => {
    let resolved = false;
    const timeout = setTimeout(() => {
      if (resolved) return;
      resolved = true;
      window.removeEventListener(eventName, onEvent as EventListener);
      resolve(false);
    }, timeoutMs);

    const onEvent = () => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timeout);
      window.removeEventListener(eventName, onEvent as EventListener);
      resolve(true);
    };

    window.addEventListener(eventName, onEvent as EventListener, { once: true });
  });
}

export function PermissionGate(props: { onGranted: () => void }) {
  const { onGranted } = props;
  const [status, setStatus] = useState<PermissionMap>(INITIAL_STATUS);
  const [checking, setChecking] = useState(false);

  const allGranted = useMemo(
    () => status.gps === "granted" && status.accelerometer === "granted" && status.gyroscope === "granted",
    [status]
  );

  const requestGps = async (): Promise<PermissionStatus> => {
    if (!navigator.geolocation) return "unsupported";

    try {
      await new Promise<void>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          () => resolve(),
          () => reject(new Error("denied")),
          { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
        );
      });
      return "granted";
    } catch {
      return "denied";
    }
  };

  const requestAccelerometer = async (): Promise<PermissionStatus> => {
    const MotionEventCtor = window.DeviceMotionEvent as
      | (typeof DeviceMotionEvent & { requestPermission?: () => Promise<"granted" | "denied"> })
      | undefined;

    if (!MotionEventCtor) return "unsupported";

    try {
      if (typeof MotionEventCtor.requestPermission === "function") {
        const result = await MotionEventCtor.requestPermission();
        if (result !== "granted") return "denied";
      }

      const hasEvent = await waitForSingleEvent("devicemotion");
      return hasEvent ? "granted" : "denied";
    } catch {
      return "denied";
    }
  };

  const requestGyroscope = async (): Promise<PermissionStatus> => {
    const OrientationEventCtor = window.DeviceOrientationEvent as
      | (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> })
      | undefined;

    if (!OrientationEventCtor) return "unsupported";

    try {
      if (typeof OrientationEventCtor.requestPermission === "function") {
        const result = await OrientationEventCtor.requestPermission();
        if (result !== "granted") return "denied";
      }

      const hasEvent = await waitForSingleEvent("deviceorientation");
      return hasEvent ? "granted" : "denied";
    } catch {
      return "denied";
    }
  };

  const runPermissionCheck = async () => {
    setChecking(true);
    setStatus(INITIAL_STATUS);

    const [gps, accelerometer, gyroscope] = await Promise.all([
      requestGps(),
      requestAccelerometer(),
      requestGyroscope(),
    ]);

    const nextStatus: PermissionMap = { gps, accelerometer, gyroscope };
    setStatus(nextStatus);
    setChecking(false);

    if (nextStatus.gps === "granted" && nextStatus.accelerometer === "granted" && nextStatus.gyroscope === "granted") {
      onGranted();
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 crt-overlay">
      <Card className="w-full max-w-2xl border-white/10 bg-[#0a0c10]/90 backdrop-blur-md shadow-2xl">
        <div className="h-1 w-full bg-gradient-to-r from-transparent via-cyan to-transparent opacity-50" />
        <CardContent className="p-8 space-y-6">
          <div>
            <h1 className="text-xl font-bold tracking-widest uppercase text-white">Device Permission Check</h1>
            <p className="mt-2 text-xs tracking-widest uppercase text-muted">
              Dashboard unlock requires GPS, Accelerometer, and Gyroscope access.
            </p>
          </div>

          <div className="space-y-3">
            <StatusRow label="GPS / Location Access" icon={Compass} status={status.gps} />
            <StatusRow label="Accelerometer Access" icon={Activity} status={status.accelerometer} />
            <StatusRow label="Gyroscope Access" icon={RotateCw} status={status.gyroscope} />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <Button onClick={runPermissionCheck} disabled={checking} className="w-full sm:w-auto">
              {checking ? "Checking Permissions..." : "Grant and Verify Permissions"}
            </Button>
            {allGranted && (
              <span className="text-xs tracking-widest uppercase text-emerald-400">All required permissions granted</span>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}