const path = require("path");
require("dotenv").config();

const UIPATH_API_TRIGGER_URL = process.env.UIPATH_API_TRIGGER_URL;
const UIPATH_PAT = process.env.UIPATH_PAT;

const ROOT_DIR = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT || 3001);

const DATA_DIR = path.join(__dirname, "..", "data");
const RESULT_FILE = "meddent-benefits-output.json";
const RESULT_PATH = path.join(DATA_DIR, RESULT_FILE);
const USERS_PATH = path.resolve(DATA_DIR, "users.json");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const PROFILE_UPLOAD_DIR = path.resolve(PUBLIC_DIR, "uploads", "profiles");


const JWT_SECRET = process.env.JWT_SECRET || "";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "2d";
const JWT_ISSUER = process.env.JWT_ISSUER || "meddent-benefits-api";
const JWT_AUDIENCE = process.env.JWT_AUDIENCE || "meddent-benefits-client";
const OTP_SECRET = process.env.OTP_SECRET || "";
const OTP_EXPIRES_MINUTES = Number(process.env.OTP_EXPIRES_MINUTES || 5);

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_SECURE = String(process.env.SMTP_SECURE || "false").toLowerCase() === "true";

const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || "";
const SMTP_FROM = process.env.SMTP_FROM || SMTP_USER;

module.exports = {
    UIPATH_API_TRIGGER_URL,
    UIPATH_PAT,
    ROOT_DIR,
    PORT,
    DATA_DIR,
    RESULT_FILE,
    RESULT_PATH,
    USERS_PATH,
    PUBLIC_DIR,
    PROFILE_UPLOAD_DIR,
    JWT_SECRET,
    JWT_EXPIRES_IN,
    JWT_ISSUER,
    JWT_AUDIENCE,
    OTP_SECRET,
    OTP_EXPIRES_MINUTES,
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS,
    SMTP_FROM,
    FRONTEND_URL,
};