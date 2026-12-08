const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const {
    JWT_SECRET, JWT_EXPIRES_IN, JWT_ISSUER, JWT_AUDIENCE,
} = require("../config/env");

function generateAccessToken(user) {
    return jwt.sign(
        { email: user.email, role: user.role || "Hospital User" },
        JWT_SECRET,
        {
            subject: String(user.id),
            expiresIn: JWT_EXPIRES_IN,
            issuer: JWT_ISSUER,
            audience: JWT_AUDIENCE,
        }
    );
}

function generateOtpChallenge(email) {
    return jwt.sign(
        { email: String(email).trim().toLowerCase(), purpose: "otp-challenge" },
        JWT_SECRET,
        { expiresIn: "10m", issuer: JWT_ISSUER, audience: JWT_AUDIENCE }
    );
}

function verifyChallenge(token, expectedPurpose) {
    const payload = jwt.verify(token, JWT_SECRET, { issuer: JWT_ISSUER, audience: JWT_AUDIENCE });
    if (payload.purpose !== expectedPurpose) throw new Error("Invalid token purpose.");
    return payload;
}

function verifyAccessToken(token) {
    return jwt.verify(token, JWT_SECRET, { issuer: JWT_ISSUER, audience: JWT_AUDIENCE });
}

function hashValue(value) {
    return crypto.createHmac("sha256", JWT_SECRET).update(String(value)).digest("hex");
}

module.exports = { generateAccessToken, generateOtpChallenge, verifyChallenge, verifyAccessToken, hashValue };