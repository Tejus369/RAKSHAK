import { useState, useEffect, useRef } from "react";
import type { SensorData } from "@shared/types";

/** Haversine distance in meters between two GPS coordinates */
function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Bearing in degrees from point 1 to point 2 */
function calcBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const toDeg = (x: number) => (x * 180) / Math.PI;
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

/** Median of an array of numbers (robust against outliers) */
function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// Dead-zone: GPS noise at standstill causes 0-3 km/h drift, clamp to 0
const SPEED_DEAD_ZONE_KMH = 3;
// Maximum plausible speed change between two GPS fixes (km/h) — reject outliers
const MAX_SPEED_JUMP_KMH = 50;
// Number of speed samples to keep for median filtering
const SPEED_BUFFER_SIZE = 5;
// EMA factor: lower = smoother (0.15 new + 0.85 prev)
const EMA_ALPHA = 0.15;

const DEFAULT_SENSOR_DATA: SensorData = {
  accX: 0,
  accY: 0,
  accZ: 1,
  gForce: 1,
  speed: 0,
  heading: 0,
  latitude: null,
  longitude: null,
  gpsAvailable: false,
  motionAvailable: false,
  usingRealSensors: false,
};

export function useSensors(enabled = true) {
  const [data, setData] = useState<SensorData>({
    ...DEFAULT_SENSOR_DATA,
  });

  const prevPos = useRef<{ lat: number; lng: number; time: number } | null>(null);
  const smoothedSpeed = useRef(0);
  const speedBuffer = useRef<number[]>([]);
  const gpsWatchId = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) {
      setData(DEFAULT_SENSOR_DATA);
      prevPos.current = null;
      smoothedSpeed.current = 0;
      speedBuffer.current = [];
      if (gpsWatchId.current !== null) {
        navigator.geolocation.clearWatch(gpsWatchId.current);
        gpsWatchId.current = null;
      }
    }
  }, [enabled]);

  // ─── GPS (browser Geolocation API → phone's built-in GNSS) ───
  useEffect(() => {
    if (!enabled) return;
    if (!navigator.geolocation) {
      console.warn("[RAKSHAK] Geolocation API not supported by this browser.");
      return;
    }

    gpsWatchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, speed: rawSpeed, heading: rawHeading } = pos.coords;
        const now = Date.now();

        // ── Compute raw speed ──
        let rawKmh = 0;

        // Layer 1: GNSS-reported speed (most accurate when available)
        if (rawSpeed !== null && rawSpeed >= 0) {
          rawKmh = rawSpeed * 3.6;
        }
        // Layer 2: Haversine fallback from consecutive GPS fixes
        else if (prevPos.current) {
          const dist = haversineDistance(prevPos.current.lat, prevPos.current.lng, latitude, longitude);
          const dt = (now - prevPos.current.time) / 1000;
          // Only compute if enough time passed (avoid division by tiny numbers)
          if (dt > 0.5) {
            rawKmh = (dist / dt) * 3.6;
          }
        }

        // ── Outlier rejection: ignore impossible speed jumps ──
        if (Math.abs(rawKmh - smoothedSpeed.current) > MAX_SPEED_JUMP_KMH && smoothedSpeed.current > 0) {
          rawKmh = smoothedSpeed.current; // keep previous value
        }

        // ── Median buffer: smooth out GPS spikes ──
        speedBuffer.current.push(rawKmh);
        if (speedBuffer.current.length > SPEED_BUFFER_SIZE) {
          speedBuffer.current.shift();
        }
        const medianSpeed = median(speedBuffer.current);

        // ── EMA smoothing on the median value ──
        smoothedSpeed.current = EMA_ALPHA * medianSpeed + (1 - EMA_ALPHA) * smoothedSpeed.current;

        // ── Dead-zone: clamp very low speeds to 0 (GPS drift noise) ──
        let finalSpeed = smoothedSpeed.current;
        if (finalSpeed < SPEED_DEAD_ZONE_KMH) {
          finalSpeed = 0;
          smoothedSpeed.current = 0; // reset EMA so it doesn't creep back up
        }

        // ── Heading ──
        let computedHeading = 0;
        if (rawHeading !== null && rawHeading >= 0) {
          computedHeading = rawHeading;
        } else if (prevPos.current && finalSpeed > SPEED_DEAD_ZONE_KMH) {
          // Only compute bearing when actually moving
          computedHeading = calcBearing(prevPos.current.lat, prevPos.current.lng, latitude, longitude);
        }

        prevPos.current = { lat: latitude, lng: longitude, time: now };

        setData((prev) => ({
          ...prev,
          speed: +finalSpeed.toFixed(1),
          heading: +computedHeading.toFixed(1),
          latitude,
          longitude,
          gpsAvailable: true,
          usingRealSensors: true,
        }));
      },
      (err) => {
        console.warn("[RAKSHAK] GPS error:", err.message);
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }
    );

    return () => {
      if (gpsWatchId.current !== null) navigator.geolocation.clearWatch(gpsWatchId.current);
    };
  }, [enabled]);

  // ─── ACCELEROMETER (DeviceMotion API → phone's built-in IMU) ───
  useEffect(() => {
    if (!enabled) return;
    const handleMotion = (e: DeviceMotionEvent) => {
      const acc = e.accelerationIncludingGravity;
      if (!acc || acc.x === null) return;

      const gx = (acc.x ?? 0) / 9.81;
      const gy = (acc.y ?? 0) / 9.81;
      const gz = (acc.z ?? 0) / 9.81;
      const totalG = Math.sqrt(gx * gx + gy * gy + gz * gz);

      setData((prev) => ({
        ...prev,
        accX: +gx.toFixed(3),
        accY: +gy.toFixed(3),
        accZ: +gz.toFixed(3),
        gForce: +totalG.toFixed(2),
        motionAvailable: true,
        usingRealSensors: true,
      }));
    };

    // iOS 13+ requires permission request
    const setupMotion = async () => {
      try {
        if (typeof (DeviceMotionEvent as any).requestPermission === "function") {
          const perm = await (DeviceMotionEvent as any).requestPermission();
          if (perm !== "granted") {
            console.warn("[RAKSHAK] Motion permission denied.");
            return;
          }
        }
        window.addEventListener("devicemotion", handleMotion);
      } catch (err) {
        console.warn("[RAKSHAK] Motion setup failed:", err);
      }
    };

    setupMotion();

    return () => {
      window.removeEventListener("devicemotion", handleMotion);
    };
  }, [enabled]);

  return data;
}
