import { MongoClient, type Collection } from "mongodb";
import type { Contact, SOSAlert, Incident, Settings, DashboardSummary, UserProfile } from "../shared/types.js";
import { sendEmergencySms } from "./notifications.js";

type CounterName = "contacts" | "sosAlerts" | "incidents";

type CounterDoc = {
  _id: CounterName;
  seq: number;
};

const DEFAULT_SETTINGS: Settings = {
  id: 1,
  crashDetectionEnabled: true,
  crashGforceThreshold: 6.5,
  overSpeedEnabled: true,
  speedLimitKmh: 80,
  drowsinessEnabled: true,
  drowsinessCheckIntervalSec: 120,
  autoSosDelaySeconds: 30,
  protectionActive: true,
};

const DEFAULT_PROFILE: UserProfile = {
  id: 1,
  clerkUserId: null,
  fullName: "",
  mobile: "",
  email: "",
  avatarUrl: "",
  dateOfBirth: "",
  bloodGroup: "",
  allergies: "",
  medicalConditions: "",
  medications: "",
  emergencyNotes: "",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export class MongoStorage {
  private client: MongoClient;
  private contactsCollection!: Collection<Contact>;
  private sosAlertsCollection!: Collection<SOSAlert>;
  private incidentsCollection!: Collection<Incident>;
  private settingsCollection!: Collection<Settings>;
  private profileCollection!: Collection<UserProfile>;
  private countersCollection!: Collection<CounterDoc>;

  constructor() {
    const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017";
    this.client = new MongoClient(mongoUri);
  }

  async connectAndSeed(): Promise<void> {
    await this.client.connect();

    const dbName = process.env.MONGODB_DB_NAME || "rakshak";
    const db = this.client.db(dbName);

    this.contactsCollection = db.collection<Contact>("contacts");
    this.sosAlertsCollection = db.collection<SOSAlert>("sosAlerts");
    this.incidentsCollection = db.collection<Incident>("incidents");
    this.settingsCollection = db.collection<Settings>("settings");
    this.profileCollection = db.collection<UserProfile>("profile");
    this.countersCollection = db.collection<CounterDoc>("counters");

    await this.seedIfNeeded();
  }

  private async seedIfNeeded(): Promise<void> {
    const settingsCount = await this.settingsCollection.countDocuments();
    if (settingsCount === 0) {
      await this.settingsCollection.insertOne(DEFAULT_SETTINGS);
    }

    const profileCount = await this.profileCollection.countDocuments();
    if (profileCount === 0) {
      await this.profileCollection.insertOne(DEFAULT_PROFILE);
    }

    const contactsCount = await this.contactsCollection.countDocuments();
    if (contactsCount === 0) {
      const now = new Date().toISOString();
      const contacts: Contact[] = [
        { id: await this.getNextId("contacts"), name: "NHAI Emergency", phone: "1033", relation: "All Emergencies", isPrimary: true, createdAt: now },
        { id: await this.getNextId("contacts"), name: "POLICE", phone: "100", relation: "Law Enforcement", isPrimary: true, createdAt: now },
        { id: await this.getNextId("contacts"), name: "AMBULANCE", phone: "108", relation: "Medical", isPrimary: true, createdAt: now },
      ];
      await this.contactsCollection.insertMany(contacts);
    }

    const incidentsCount = await this.incidentsCollection.countDocuments();
    if (incidentsCount === 0) {
      const now = new Date();
      const incidents: Incident[] = [
        { id: await this.getNextId("incidents"), type: "crash", severity: "critical", latitude: 28.6139, longitude: 77.209, mapsLink: "https://www.google.com/maps?q=28.6139,77.2090", gForce: 7.2, speed: 65, sosTriggered: true, createdAt: new Date(now.getTime() - 2 * 86400000).toISOString() },
        { id: await this.getNextId("incidents"), type: "drowsiness", severity: "low", latitude: 19.076, longitude: 72.8777, mapsLink: "https://www.google.com/maps?q=19.0760,72.8777", gForce: 1.1, speed: 42, sosTriggered: false, createdAt: new Date(now.getTime() - 5 * 86400000).toISOString() },
        { id: await this.getNextId("incidents"), type: "overspeeding", severity: "medium", latitude: 12.9716, longitude: 77.5946, mapsLink: "https://www.google.com/maps?q=12.9716,77.5946", gForce: 1.3, speed: 95, sosTriggered: false, createdAt: new Date(now.getTime() - 3 * 86400000).toISOString() },
        { id: await this.getNextId("incidents"), type: "crash", severity: "high", latitude: 13.0827, longitude: 80.2707, mapsLink: "https://www.google.com/maps?q=13.0827,80.2707", gForce: 5.8, speed: 55, sosTriggered: false, createdAt: new Date(now.getTime() - 86400000).toISOString() },
      ];
      await this.incidentsCollection.insertMany(incidents);
    }
  }

  private async getNextId(name: CounterName): Promise<number> {
    const updated = await this.countersCollection.findOneAndUpdate(
      { _id: name },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: "after" }
    );

    return updated?.seq ?? 1;
  }

  private sanitizeDoc<T extends { [key: string]: unknown }>(doc: T): T {
    const { _id, ...rest } = doc as T & { _id?: unknown };
    void _id;
    return rest as T;
  }

  async getContacts(): Promise<Contact[]> {
    const contacts = await this.contactsCollection.find().sort({ isPrimary: -1, createdAt: -1 }).toArray();
    return contacts.map((contact) => this.sanitizeDoc(contact));
  }

  async createContact(data: Omit<Contact, "id" | "createdAt">): Promise<Contact> {
    const contact: Contact = {
      ...data,
      id: await this.getNextId("contacts"),
      createdAt: new Date().toISOString(),
    };
    await this.contactsCollection.insertOne(contact);
    return contact;
  }

  async deleteContact(id: number): Promise<boolean> {
    const result = await this.contactsCollection.deleteOne({ id });
    return result.deletedCount > 0;
  }

  async getActiveSOS(): Promise<SOSAlert[]> {
    const alerts = await this.sosAlertsCollection.find({ status: "active" }).sort({ createdAt: -1 }).toArray();
    return alerts.map((alert) => this.sanitizeDoc(alert));
  }

  async triggerSOS(data: { type: SOSAlert["type"]; latitude: number | null; longitude: number | null; gForce: number | null; speed: number | null }): Promise<SOSAlert> {
    const hasCoordinates = data.latitude !== null && data.longitude !== null;
    const mapsLink = hasCoordinates ? `https://www.google.com/maps?q=${data.latitude},${data.longitude}` : null;
    const contacts = await this.contactsCollection.find().toArray();
    const profile = await this.getProfile();
    const contactsNotified = await sendEmergencySms({
      contacts: contacts.map((contact) => this.sanitizeDoc(contact)),
      profile,
      type: data.type,
      latitude: data.latitude,
      longitude: data.longitude,
      gForce: data.gForce,
      speed: data.speed,
    });
    const nowIso = new Date().toISOString();

    const alert: SOSAlert = {
      id: await this.getNextId("sosAlerts"),
      type: data.type,
      status: "active",
      latitude: data.latitude,
      longitude: data.longitude,
      mapsLink,
      gForce: data.gForce,
      speed: data.speed,
      contactsNotified,
      createdAt: nowIso,
      resolvedAt: null,
    };

    await this.sosAlertsCollection.insertOne(alert);

    const severityMap: Record<SOSAlert["type"], Incident["severity"]> = {
      crash: "critical",
      drowsiness: "high",
      manual: "medium",
      overspeeding: "high",
    };

    const incident: Incident = {
      id: await this.getNextId("incidents"),
      type: data.type === "manual" ? "crash" : data.type,
      severity: severityMap[data.type],
      latitude: data.latitude,
      longitude: data.longitude,
      mapsLink,
      gForce: data.gForce,
      speed: data.speed,
      sosTriggered: true,
      createdAt: nowIso,
    };

    await this.incidentsCollection.insertOne(incident);
    return alert;
  }

  async cancelSOS(id: number): Promise<SOSAlert | null> {
    const resolvedAt = new Date().toISOString();
    const result = await this.sosAlertsCollection.findOneAndUpdate(
      { id, status: "active" },
      { $set: { status: "cancelled", resolvedAt } },
      { returnDocument: "after" }
    );

    return result ? this.sanitizeDoc(result) : null;
  }

  async getIncidents(): Promise<Incident[]> {
    const incidents = await this.incidentsCollection.find().sort({ createdAt: -1 }).toArray();
    return incidents.map((incident) => this.sanitizeDoc(incident));
  }

  async getSettings(): Promise<Settings> {
    const settings = await this.settingsCollection.findOne({ id: 1 });
    if (!settings) {
      await this.settingsCollection.insertOne(DEFAULT_SETTINGS);
      return { ...DEFAULT_SETTINGS };
    }
    return this.sanitizeDoc(settings);
  }

  async getProfile(): Promise<UserProfile> {
    const profile = await this.profileCollection.findOne({ id: 1 });
    if (!profile) {
      await this.profileCollection.insertOne(DEFAULT_PROFILE);
      return { ...DEFAULT_PROFILE };
    }
    return this.sanitizeDoc(profile);
  }

  async updateProfile(data: Partial<Omit<UserProfile, "id" | "createdAt" | "updatedAt">>): Promise<UserProfile> {
    const current = await this.getProfile();
    const nowIso = new Date().toISOString();

    const merged: UserProfile = {
      ...current,
      ...data,
      id: 1,
      createdAt: current.createdAt,
      updatedAt: nowIso,
    };

    await this.profileCollection.updateOne({ id: 1 }, { $set: merged }, { upsert: true });
    return this.getProfile();
  }

  async updateSettings(data: Partial<Omit<Settings, "id">>): Promise<Settings> {
    await this.settingsCollection.updateOne(
      { id: 1 },
      { $set: data, $setOnInsert: { id: 1 } },
      { upsert: true }
    );
    return this.getSettings();
  }

  async getDashboardSummary(): Promise<DashboardSummary> {
    const settings = await this.getSettings();
    const weekAgoIso = new Date(Date.now() - 7 * 86400000).toISOString();

    const [totalIncidents, incidentsThisWeek, activeSosAlerts, recentIncidents] = await Promise.all([
      this.incidentsCollection.countDocuments(),
      this.incidentsCollection.countDocuments({ createdAt: { $gte: weekAgoIso } }),
      this.sosAlertsCollection.countDocuments({ status: "active" }),
      this.incidentsCollection.find().sort({ createdAt: -1 }).limit(3).toArray(),
    ]);

    return {
      protectionStatus: settings.protectionActive,
      totalIncidents,
      incidentsThisWeek,
      activeSosAlerts,
      recentIncidents: recentIncidents.map((incident) => this.sanitizeDoc(incident)),
      speedLimitKmh: settings.speedLimitKmh,
    };
  }
}

export const storage = new MongoStorage();
