import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { storage } from "./storage.js";

export const router = Router();

// --- Contacts ---
router.get("/contacts", async (_req: Request, res: Response) => {
  res.json(await storage.getContacts());
});

const createContactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").regex(/^[a-zA-Z\s]+$/, "Name can only contain letters and spaces"),
  phone: z.string().regex(/^\+91[ -]?\d{5}[ -]?\d{5}$/, "Must be a valid Indian phone number (e.g., +91 98765 43210)"),
  relation: z.string().min(2, "Relation must be at least 2 characters"),
  isPrimary: z.boolean().default(false),
});

router.post("/contacts", async (req: Request, res: Response) => {
  const parsed = createContactSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  const contact = await storage.createContact(parsed.data);
  res.status(201).json(contact);
});

router.delete("/contacts/:id", async (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }
  const deleted = await storage.deleteContact(id);
  if (!deleted) { res.status(404).json({ error: "Contact not found" }); return; }
  res.json({ success: true });
});

// --- SOS ---
router.get("/sos/active", async (_req: Request, res: Response) => {
  res.json(await storage.getActiveSOS());
});

const triggerSOSSchema = z.object({
  type: z.enum(["crash", "manual", "drowsiness", "overspeeding"]),
  latitude: z.number().nullable().default(null),
  longitude: z.number().nullable().default(null),
  gForce: z.number().nullable().default(null),
  speed: z.number().nullable().default(null),
});

router.post("/sos/trigger", async (req: Request, res: Response) => {
  const parsed = triggerSOSSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  const alert = await storage.triggerSOS(parsed.data);
  res.status(201).json(alert);
});

router.post("/sos/:id/cancel", async (req: Request, res: Response) => {
  const id = parseInt(req.params.id as string);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }
  const alert = await storage.cancelSOS(id);
  if (!alert) { res.status(404).json({ error: "Active SOS not found" }); return; }
  res.json(alert);
});

// --- Incidents ---
router.get("/incidents", async (_req: Request, res: Response) => {
  res.json(await storage.getIncidents());
});

// --- Settings ---
router.get("/settings", async (_req: Request, res: Response) => {
  res.json(await storage.getSettings());
});

// --- Profile ---
router.get("/profile", async (_req: Request, res: Response) => {
  res.json(await storage.getProfile());
});

const updateProfileSchema = z.object({
  clerkUserId: z.string().nullable().optional(),
  fullName: z.string().trim().min(2).max(80).optional(),
  mobile: z.string().trim().regex(/^\+?[1-9]\d{7,14}$/, "Must be a valid mobile number in international format").optional(),
  email: z.string().email().optional(),
  avatarUrl: z.string().url().optional().or(z.literal("")),
  dateOfBirth: z.string().optional(),
  bloodGroup: z.string().max(10).optional(),
  allergies: z.string().max(500).optional(),
  medicalConditions: z.string().max(500).optional(),
  medications: z.string().max(500).optional(),
  emergencyNotes: z.string().max(1000).optional(),
});

router.put("/profile", async (req: Request, res: Response) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  const profile = await storage.updateProfile(parsed.data);
  res.json(profile);
});

const updateSettingsSchema = z.object({
  crashDetectionEnabled: z.boolean().optional(),
  crashGforceThreshold: z.number().min(1).max(20).optional(),
  overSpeedEnabled: z.boolean().optional(),
  speedLimitKmh: z.number().min(10).max(300).optional(),
  drowsinessEnabled: z.boolean().optional(),
  drowsinessCheckIntervalSec: z.number().min(10).max(600).optional(),
  autoSosDelaySeconds: z.number().min(5).max(120).optional(),
  protectionActive: z.boolean().optional(),
});

router.put("/settings", async (req: Request, res: Response) => {
  const parsed = updateSettingsSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  const settings = await storage.updateSettings(parsed.data);
  res.json(settings);
});

// --- Dashboard ---
router.get("/dashboard/summary", async (_req: Request, res: Response) => {
  res.json(await storage.getDashboardSummary());
});
