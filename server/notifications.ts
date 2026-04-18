import type { Contact, SOSAlert, UserProfile } from "../shared/types.js";
import twilio, { type Twilio } from "twilio";

function normalizePhoneToE164(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");

  if (digits.length === 12 && digits.startsWith("91")) {
    return `+${digits}`;
  }

  if (digits.length === 10) {
    return `+91${digits}`;
  }

  return null;
}

function buildEmergencyMessage(input: {
  type: SOSAlert["type"];
  profile: UserProfile;
  latitude: number | null;
  longitude: number | null;
  gForce: number | null;
  speed: number | null;
}): string {
  const gForceText = input.gForce !== null ? `${input.gForce.toFixed(2)}G` : "N/A";
  const speedText = input.speed !== null ? `${Math.round(input.speed)} km/h` : "N/A";
  const latitudeText = input.latitude !== null ? input.latitude.toFixed(6) : "N/A";
  const longitudeText = input.longitude !== null ? input.longitude.toFixed(6) : "N/A";
  const personName = input.profile.fullName.trim() || "Unknown";
  const personMobile = input.profile.mobile.trim() || "Unknown";
  const eventTime = new Date();
  const dateText = eventTime.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const dayText = eventTime.toLocaleDateString("en-IN", { weekday: "long" });
  const timeText = eventTime.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
  const mapText =
    input.latitude !== null && input.longitude !== null
      ? `https://www.google.com/maps?q=${input.latitude},${input.longitude}`
      : "Location unavailable";

  return [
    "RAKSHAK SOS ALERT:",
    "CRITICAL EMERGENCY DETECTED",
    `Date: ${dateText}`,
    `Day: ${dayText}`,
    `Time: ${timeText}`,
    `Name: ${personName}`,
    `Mobile: ${personMobile}`,
    `Coordinates: ${latitudeText}, ${longitudeText}`,
    `Google Maps: ${mapText}`,
    `G-Force: ${gForceText}`,
    `Speed: ${speedText}`,
  ].join("\n");
}

function createTwilioClient(): Twilio | null {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const apiKeySid = process.env.TWILIO_API_KEY_SID;
  const apiKeySecret = process.env.TWILIO_API_KEY_SECRET;

  if (!accountSid) {
    console.warn("[RAKSHAK] TWILIO_ACCOUNT_SID not set; skipping SMS notification.");
    return null;
  }

  if (apiKeySid && apiKeySecret) {
    return twilio(apiKeySid, apiKeySecret, { accountSid });
  }

  if (authToken) {
    return twilio(accountSid, authToken);
  }

  console.warn("[RAKSHAK] Twilio credentials missing; set TWILIO_AUTH_TOKEN or TWILIO_API_KEY_SID/TWILIO_API_KEY_SECRET.");
  return null;
}

export async function sendEmergencySms(input: {
  contacts: Contact[];
  profile: UserProfile;
  type: SOSAlert["type"];
  latitude: number | null;
  longitude: number | null;
  gForce: number | null;
  speed: number | null;
}): Promise<number> {
  const fromNumber = process.env.TWILIO_FROM_NUMBER;
  if (!fromNumber) {
    console.warn("[RAKSHAK] TWILIO_FROM_NUMBER not set; skipping SMS notification.");
    return 0;
  }

  const client = createTwilioClient();
  if (!client) return 0;

  const numbers = Array.from(
    new Set(
      input.contacts
        .map((contact) => normalizePhoneToE164(contact.phone))
        .filter((phone): phone is string => phone !== null)
    )
  );

  if (numbers.length === 0) {
    console.warn("[RAKSHAK] No valid mobile numbers found for Twilio notification.");
    return 0;
  }

  const message = buildEmergencyMessage(input);
  let successCount = 0;

  for (const number of numbers) {
    try {
      await client.messages.create({
        from: fromNumber,
        to: number,
        body: message,
      });
      successCount += 1;
    } catch (error) {
      console.error(`[RAKSHAK] Twilio SMS failed for ${number}:`, error);
    }
  }

  return successCount;
}
