const nodemailer = require("nodemailer");
const crypto = require("crypto");

const {
    OTP_SECRET,
    OTP_EXPIRES_MINUTES,
    SMTP_HOST,
    SMTP_PORT,
    SMTP_SECURE,
    SMTP_USER,
    SMTP_PASS,
    SMTP_FROM,
} = require("../config/env");

const otpStore = new Map();

if (!OTP_SECRET) {
    throw new Error("OTP_SECRET is missing from .env");
}

if (!SMTP_USER || !SMTP_PASS) {
    throw new Error("SMTP_USER or SMTP_PASS is missing from .env");
}

const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
});

function digestOtp(email, otp) {
    return crypto
        .createHmac("sha256", OTP_SECRET)
        .update(`${String(email).trim().toLowerCase()}:${otp}`)
        .digest("hex");
}

async function sendOtp(email) {
    const normalized = String(email).trim().toLowerCase();

    const otp = String(crypto.randomInt(0, 1000000)).padStart(6, "0");

    otpStore.set(normalized, {
        digest: digestOtp(normalized, otp),
        expiresAt: Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000,
        attempts: 0,
    });

    try {
        await transporter.sendMail({
            from: SMTP_FROM,
            to: normalized,
            subject: "Your MEDDENT login verification code",
            text: `Your MEDDENT verification code is ${otp}. It expires in ${OTP_EXPIRES_MINUTES} minutes.`,
            html: `
                <p>Your MEDDENT verification code is:</p>
                <h2>${otp}</h2>
                <p>It expires in ${OTP_EXPIRES_MINUTES} minutes.</p>
                <p>If you did not request this code, you can ignore this email.</p>
            `,
        });

        console.log("Login OTP email sent successfully.");
    } catch (error) {
        otpStore.delete(normalized);

        // Log diagnostic details, never credentials or the OTP.
        console.error("SMTP email delivery failed:", {
            code: error.code,
            command: error.command,
            responseCode: error.responseCode,
            message: error.message,
        });

        throw error;
    }
}

async function verifyOtp(email, otp) {
    const normalized = String(email).trim().toLowerCase();
    const record = otpStore.get(normalized);

    if (
        !record ||
        Date.now() > record.expiresAt ||
        record.attempts >= 5
    ) {
        otpStore.delete(normalized);
        return false;
    }

    record.attempts += 1;

    const supplied = Buffer.from(digestOtp(normalized, otp), "hex");
    const expected = Buffer.from(record.digest, "hex");

    const valid =
        supplied.length === expected.length &&
        crypto.timingSafeEqual(supplied, expected);

    if (valid) {
        otpStore.delete(normalized);
    }

    return valid;
}

module.exports = { sendOtp, verifyOtp };