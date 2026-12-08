require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");
const { PORT, JWT_SECRET, PUBLIC_DIR, OTP_SECRET } = require("./config/env");

const apiRoutes = require("./routes");
const app = express();

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true,
}));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve files inside the public directory.
app.use("/uploads", express.static(path.join(PUBLIC_DIR, "uploads")));

app.get("/", (_req, res) => {
  res.json({ name: "MEDDENT Benefits Accelerator API", status: "running" });
});

// Common API routes
app.use("/api", apiRoutes);

app.use((err, _req, res, _next) => {
  console.error("Unhandled API error:", err);
  res.status(err.status || 500).json({
    status: "error",
    message: err.message || "Internal server error.",
  });
});

function validateEnvironment() {
  const required = {
    JWT_SECRET,
    OTP_SECRET,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    UIPATH_API_TRIGGER_URL: process.env.UIPATH_API_TRIGGER_URL,
    UIPATH_PAT: process.env.UIPATH_PAT,
  };
  const missing = Object.entries(required).filter(([, value]) => !value || String(value).includes("REPLACE_WITH")).map(([key]) => key);
  if (missing.length) {
    console.error(`Missing required environment settings: ${missing.join(", ")}`);
    process.exit(1);
  }
}

function ensureDirectories() {
  const { DATA_DIR, PROFILE_UPLOAD_DIR } = require("./config/env");
  for (const directory of [DATA_DIR, PUBLIC_DIR, PROFILE_UPLOAD_DIR]) {
    fs.mkdirSync(directory, { recursive: true });
  }
}

validateEnvironment();
ensureDirectories();

app.listen(PORT, () => {
  console.log(`MEDDENT API running at http://localhost:${PORT}`);
});