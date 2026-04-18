export interface Contact {
  id: number;
  name: string;
  phone: string;
  relation: string;
  isPrimary: boolean;
  createdAt: string;
}

export interface SOSAlert {
  id: number;
  type: "crash" | "manual" | "drowsiness" | "overspeeding";
  status: "active" | "cancelled" | "resolved";
  latitude: number | null;
  longitude: number | null;
  mapsLink: string | null;
  gForce: number | null;
  speed: number | null;
  contactsNotified: number;
  createdAt: string;
  resolvedAt: string | null;
}

export interface Incident {
  id: number;
  type: "crash" | "overspeeding" | "drowsiness";
  severity: "low" | "medium" | "high" | "critical";
  latitude: number | null;
  longitude: number | null;
  mapsLink: string | null;
  gForce: number | null;
  speed: number | null;
  sosTriggered: boolean;
  createdAt: string;
}

export interface Settings {
  id: number;
  crashDetectionEnabled: boolean;
  crashGforceThreshold: number;
  overSpeedEnabled: boolean;
  speedLimitKmh: number;
  drowsinessEnabled: boolean;
  drowsinessCheckIntervalSec: number;
  autoSosDelaySeconds: number;
  protectionActive: boolean;
}

export interface DashboardSummary {
  protectionStatus: boolean;
  totalIncidents: number;
  incidentsThisWeek: number;
  activeSosAlerts: number;
  recentIncidents: Incident[];
  speedLimitKmh?: number;
}

export interface UserProfile {
  id: number;
  clerkUserId: string | null;
  fullName: string;
  mobile: string;
  email: string;
  avatarUrl: string;
  dateOfBirth: string;
  bloodGroup: string;
  allergies: string;
  medicalConditions: string;
  medications: string;
  emergencyNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SensorData {
  accX: number;
  accY: number;
  accZ: number;
  gForce: number;
  speed: number;
  heading: number;
  latitude: number | null;
  longitude: number | null;
  gpsAvailable: boolean;
  motionAvailable: boolean;
  usingRealSensors: boolean;
}
