# Rakshak Documentation 2 (Functional Audit + Permission-Gated Flow)

Last updated: 18 April 2026

## 1) Audit Scope
This document summarizes a code-level audit of the current Rakshak implementation and verifies whether the key product flow is implemented end-to-end.

Audited areas:
- Authentication flow (Clerk)
- Post-login profile completion flow (name + mobile mandatory)
- Post-login permission gating for GPS + accelerometer + gyroscope
- Sensor ingestion and crash-trigger logic
- Manual SOS behavior
- SMS notification integration (Twilio)
- Backend APIs and MongoDB persistence behavior

## 2) Functional Flow Status
### 2.1 User Login/Register
Status: Implemented
- Clerk Sign In / Sign Up is integrated in `client/src/pages/Auth.tsx`.
- Session state is enforced in `client/src/App.tsx`.
- Unauthenticated users cannot access dashboard routes.

### 2.2 Mandatory Sensor Permission Gate Before Dashboard
Status: Implemented
- New explicit gate in `client/src/components/PermissionGate.tsx`.
- Dashboard unlock requires all three to be granted:
  - GPS (Geolocation)
  - Accelerometer (DeviceMotion)
  - Gyroscope (DeviceOrientation)
- `client/src/App.tsx` now renders `PermissionGate` after login and before dashboard.
- Dashboard is shown only after all permission checks return granted.

### 2.3 Mandatory Profile Completion Before Permission Gate
Status: Implemented
- `client/src/App.tsx` now enforces profile completion after Clerk login.
- New onboarding screen in `client/src/pages/ProfileSetup.tsx` requires:
  - Full Name
  - Mobile Number
- Flow order is now:
  - Login/Register
  - Profile Setup
  - Permission Gate
  - Dashboard

### 2.4 Profile Section With Personal + Medical Details
Status: Implemented
- New page `client/src/pages/Profile.tsx`.
- Accessible via sidebar `Profile` nav item.
- Supports updating:
  - Avatar URL
  - Full name
  - Mobile
  - Email
  - Date of birth
  - Blood group
  - Allergies
  - Medical conditions
  - Medications
  - Emergency notes

### 2.5 Sensor Pipeline Activation Control
Status: Implemented
- `useSensors` now accepts `enabled` flag in `client/src/hooks/useSensors.ts`.
- Sensor watchers/listeners are disabled until permission gate succeeds.
- On disable, sensor state resets to safe defaults.

### 2.6 Manual SOS
Status: Implemented
- Manual SOS button flow is active.
- `POST /api/sos/trigger` creates alert + incident.
- Twilio SMS dispatch is called as part of trigger flow.

### 2.7 Automatic SOS via G-Force Spikes
Status: Implemented (threshold-based)
- In `client/src/App.tsx`, auto-trigger checks run after permissions are granted.
- If protection is active and `gForce >= crashGforceThreshold`, countdown starts.
- Countdown completion triggers SOS request.

## 3) Backend Behavior Summary
### 3.1 Persistence
Status: Implemented
- MongoDB-backed storage in `server/storage.ts`.
- Collections:
  - contacts
  - sosAlerts
  - incidents
  - settings
  - profile
  - counters (numeric IDs)

### 3.2 API Endpoints
Status: Implemented
- Contacts: list/create/delete
- SOS: active/trigger/cancel
- Incidents: list
- Settings: get/update
- Profile: get/update
- Dashboard summary: get

### 3.3 SMS Dispatch
Status: Implemented
- Twilio integration in `server/notifications.ts`.
- Supports:
  - Account SID + Auth Token
  - Account SID + API Key SID + API Key Secret
- Sends to all valid E.164-normalized contact numbers.
- `contactsNotified` reflects successful Twilio sends.
- SMS Name/Mobile fields are now sourced from stored profile data (not static env placeholders).

## 4) Current SMS Template
The message currently includes:
- RAKSHAK SOS ALERT
- CRITICAL EMERGENCY DETECTED
- Date
- Day
- Time
- Name
- Mobile
- Coordinates
- Google Maps URL
- G-Force
- Speed

Name/Mobile values come from MongoDB `profile` record.

## 5) Permission-Gated Runtime Sequence
1. User signs in with Clerk.
2. App checks profile completion.
3. If Full Name or Mobile is missing, app shows Profile Setup screen.
4. After profile completion, app shows Permission Gate screen.
5. User taps Grant and Verify Permissions.
6. App verifies GPS + accelerometer + gyroscope.
7. If all granted, dashboard and sensor monitoring become active.
8. Manual or automatic SOS can then trigger SMS notifications.

## 6) Functional Checklist
- Login/Register present: Yes
- Dashboard blocked until authenticated: Yes
- Profile setup required before permissions/dashboard: Yes
- Dashboard blocked until 3 permissions granted: Yes
- GPS ingestion active only after permission: Yes
- Accelerometer ingestion active only after permission: Yes
- Gyroscope permission required before dashboard: Yes
- Manual SOS sends notifications: Yes (provider/credential dependent)
- Auto-crash threshold SOS flow: Yes
- MongoDB persistence for incidents/alerts/settings: Yes
- MongoDB persistence for profile/medical data: Yes

## 7) Remaining Practical Considerations
These are not blockers for requested flow but important for production:
- Trial Twilio accounts require recipient number verification.
- Some devices/browsers may report motion/orientation events differently.
- Server APIs are not yet protected by auth middleware.
- Chunk size warning exists in frontend build (performance optimization task).

## 8) Conclusion
The requested functional requirement is now enforced in code:
- After login, users must first complete profile (name + mobile), then grant GPS + accelerometer + gyroscope permissions before dashboard access.
- Manual and automatic SOS flows are active.
- SOS notifications are integrated through Twilio and persisted in MongoDB-backed records, with SMS identity fields populated from profile data.
