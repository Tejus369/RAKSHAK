# Rakshak Documentation

Last updated: 18 April 2026

## 1. Project Overview
Rakshak is a road-safety monitoring platform with a React frontend, Express backend, MongoDB persistence, and Clerk-based authentication.

Core goals:
- Monitor motion and location telemetry in near real time.
- Detect crash-like high G-force events.
- Trigger SOS alerts manually or automatically.
- Persist incidents, contacts, alerts, and settings in MongoDB.
- Send emergency SMS notifications via Twilio when SOS is triggered.

High-level architecture:
- Client: React + TypeScript + Vite + Tailwind in client/.
- Server: Express + TypeScript in server/.
- Auth: Clerk for sign-in and sign-up.
- Database: MongoDB Atlas via official mongodb driver.
- Shared contracts: TypeScript interfaces in shared/.

## 2. Tech Stack
Frontend:
- React 18
- TypeScript
- Vite
- TailwindCSS + PostCSS
- Wouter routing
- TanStack Query
- Clerk React SDK
- Leaflet + react-leaflet

Backend:
- Node.js + Express
- mongodb driver
- Zod validation
- CORS
- dotenv
- Twilio SMS API integration

Build tooling:
- tsx
- concurrently

## 3. Workspace Structure
- client/: frontend source and static assets.
- server/: API, startup bootstrap, Mongo storage implementation.
- shared/: shared API contracts.
- documentation.md: project-wide technical and setup documentation.

## 4. Runtime Flow
### 4.1 Boot
1. client/src/main.tsx loads ClerkProvider (using VITE_CLERK_PUBLISHABLE_KEY) and QueryClientProvider.
2. client/src/App.tsx checks Clerk session state.
3. server/index.ts loads environment variables, connects to MongoDB, then starts HTTP server.

### 4.2 Authentication
1. If no Clerk session, App renders client/src/pages/Auth.tsx.
2. Auth page provides login and registration using Clerk SignIn and SignUp components.
3. After authentication, app routes and data queries are enabled.
4. Logout uses Clerk signOut.

### 4.3 Telemetry and Auto SOS
1. useSensors hook ingests GPS and motion data.
2. App monitors G-force against settings.crashGforceThreshold.
3. If conditions match, CountdownOverlay starts.
4. On countdown completion, client triggers POST /api/sos/trigger.

### 4.4 API + Persistence
1. Routes in server/routes.ts expose REST endpoints.
2. MongoStorage in server/storage.ts executes all CRUD operations.
3. Collections used: contacts, sosAlerts, incidents, settings, counters.
4. Counters collection maintains sequential numeric IDs used by shared types.
5. On each SOS trigger, server sends SMS notifications through Twilio and stores contactsNotified count.

## 5. Client Application
### 5.1 Routes
client/src/App.tsx:
- / -> Command Center
- /contacts -> Emergency Contacts
- /incidents -> Incident History
- /simulate -> Simulator
- fallback -> 404 state

### 5.2 Auth Page
client/src/pages/Auth.tsx:
- Themed security-style UI.
- Toggle between login and register mode.
- Uses Clerk hosted auth widgets in virtual routing mode.

### 5.3 Key Components
- Sidebar: navigation, session context display, logout action.
- SOSButton: manual SOS trigger.
- CountdownOverlay: timed auto-SOS confirmation.
- TelemetryFeed and LiveMap: live telemetry and geospatial context.

## 6. Server Application
### 6.1 Startup
server/index.ts:
- Loads dotenv config.
- Connects to Mongo before listening.
- Exits with diagnostics when DB connection fails.

### 6.2 Endpoints
Contacts:
- GET /api/contacts
- POST /api/contacts
- DELETE /api/contacts/:id

SOS:
- GET /api/sos/active
- POST /api/sos/trigger
- POST /api/sos/:id/cancel

Incidents:
- GET /api/incidents

Settings:
- GET /api/settings
- PUT /api/settings

Dashboard:
- GET /api/dashboard/summary

### 6.3 Mongo Storage Model
server/storage.ts:
- Contacts, alerts, incidents, settings stored in MongoDB.
- settings seeded once using id=1.
- Default emergency contacts and demo incidents seeded when empty.
- Numeric IDs generated atomically through counters collection.
- SOS trigger flow invokes server/notifications.ts to notify valid mobile numbers.

## 7. Shared Contracts
shared/types.ts defines:
- Contact
- SOSAlert
- Incident
- Settings
- DashboardSummary
- SensorData

## 8. Configuration and Environment
### 8.1 Root .env (Backend)
Use root .env for server variables:
- MONGODB_URI
- MONGODB_DB_NAME (optional, defaults to rakshak)
- PORT (optional, defaults to 5000)
- TWILIO_ACCOUNT_SID
- TWILIO_AUTH_TOKEN or TWILIO_API_KEY_SID and TWILIO_API_KEY_SECRET
- TWILIO_FROM_NUMBER

Reference template: .env.example

### 8.2 Client Environment
Use client/.env for frontend secrets:
- VITE_CLERK_PUBLISHABLE_KEY

Reference template: client/.env.example

### 8.3 Scripts
package.json scripts:
- npm run dev
- npm run dev:server
- npm run dev:client
- npm run build
- npm start

## 9. Setup Guide
### 9.1 MongoDB Atlas Setup
1. Create Atlas cluster.
2. Create DB user with readWrite permissions.
3. Add IP in Network Access.
4. Put Atlas URI in root .env as MONGODB_URI.

### 9.2 Twilio Setup
1. Create a Twilio account and obtain Account SID and Auth Token.
2. Add TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in root .env.
3. Add TWILIO_FROM_NUMBER as a Twilio-verified sender number in E.164 format.
4. Optional: use API Key auth via TWILIO_API_KEY_SID and TWILIO_API_KEY_SECRET.
5. Keep emergency contacts as valid mobile numbers (+91 format recommended).

### 9.3 Clerk Setup
1. Create Clerk application.
2. Copy publishable key.
3. Add VITE_CLERK_PUBLISHABLE_KEY in client/.env.
4. Configure allowed origins and redirect URLs in Clerk dashboard for local development.

### 9.4 Run Locally
1. npm install
2. npm run dev
3. Open http://localhost:5173

## 10. Security and Operational Notes
Current state:
- Authentication is handled by Clerk session management.
- Database persistence is handled by MongoDB Atlas.
- API routes are currently not guarded by auth middleware.
- SOS flow sends SMS using Twilio when credentials and sender are configured.

Recommended next hardening:
1. Add server-side auth checks for all sensitive API routes.
2. Restrict CORS origins by environment.
3. Add rate limiting and request logging.
4. Add audit logging for SOS and incident mutations.

## 11. Troubleshooting
### 11.1 Vite Proxy Errors for /api/*
Symptom: ECONNREFUSED 127.0.0.1:5000 from Vite.
Cause: backend not running (often DB connection failure).
Fix: verify MongoDB URI, Atlas user, and network access.

### 11.2 Atlas TLS/Internal Error
Symptom: tlsv1 alert internal error from Mongo driver.
Common fixes:
1. Allow your current IP in Atlas Network Access.
2. Verify user credentials.
3. URL-encode password special characters.
4. Use Atlas-provided Node.js SRV connection string.

### 11.3 Clerk Not Loading
Symptom: app shows Clerk configuration missing screen.
Fix: set VITE_CLERK_PUBLISHABLE_KEY in client/.env and restart Vite.

### 11.4 Twilio Delivery/Permission Errors
Symptom: Twilio returns authentication or sender permission errors and contactsNotified remains 0.
Fix options:
1. Verify TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN are correct.
2. Ensure TWILIO_FROM_NUMBER is purchased/verified in Twilio.
3. For trial accounts, verify the recipient number in Twilio console.
4. For API key auth, ensure key/secret pair belongs to the same account SID.

## 12. Recently Applied Changes
1. Replaced prototype localStorage auth with Clerk-based login/register flow.
2. Added ClerkProvider at frontend root and missing-key fallback screen.
3. Migrated backend persistence from in-memory store to MongoDB.
4. Added environment templates for backend and client.
5. Updated startup diagnostics for Mongo connection failures.
6. Replaced Textbelt with Twilio notification sending on SOS trigger.
