import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { router } from "./routes.js";
import { storage } from "./storage.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// API routes
app.use("/api", router);

// Serve static files in production
const distPath = path.join(__dirname, "../dist");
app.use(express.static(distPath));
app.get("*", (_req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

storage.connectAndSeed()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`[RAKSHAK] MongoDB connected`);
      console.log(`[RAKSHAK] Server online — port ${PORT}`);
      console.log(`[RAKSHAK] API endpoints ready at /api`);
    });
  })
  .catch((error) => {
    console.error("[RAKSHAK] Failed to connect MongoDB:", error);
    console.error("[RAKSHAK] Atlas checklist: ensure DB user exists, password is correct, and your IP is allowed in Atlas Network Access.");
    console.error("[RAKSHAK] If password has special characters, URL-encode it in MONGODB_URI.");
    process.exit(1);
  });
