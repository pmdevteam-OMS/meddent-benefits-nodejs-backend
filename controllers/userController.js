const fs = require("fs/promises");
const path = require("path");
const bcrypt = require("bcryptjs");
const { readUsers, writeUsers, normalizeEmail, toPublicUser } = require("../services/userStore");
const { sendOtp, verifyOtp } = require("../services/emailService");
const { generateAccessToken, generateOtpChallenge, verifyChallenge } = require("../services/tokenService");
const { USERS_PATH } = require("../config/env");
const { uploadDirectory } = require("../middleware/profileUpload");

async function cleanupNewUpload(filePath) {
  if (!filePath) return;
  await fs.unlink(filePath).catch((error) => {
    if (error.code !== "ENOENT") console.error("Uploaded image cleanup failed:", error.message);
  });
}

async function failValidation(req, res, statusCode, message) {
  await cleanupNewUpload(req.file?.path);
  return res.status(statusCode).json({ success: false, status: "error", message });
}

async function deleteUploadedImage(imagePath) {
  if (typeof imagePath !== "string" || !imagePath.startsWith("/uploads/profiles/")) return;
  const filename = path.basename(imagePath);
  if (!filename || filename !== imagePath.split("/").pop()) return;
  await fs.unlink(path.join(uploadDirectory, filename)).catch((error) => {
    if (error.code !== "ENOENT") console.error("Unable to delete old profile image:", error.message);
  });
}

// Register a new user account
const registerUser = async (req, res) => {
  try {
    const fullName = String(req.body.fullName || "").trim();
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || "");
    if (!fullName || !email || !password) return res.status(400).json({ success: false, message: "Full name, email, and password are required." });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ success: false, message: "Enter a valid email address." });
    if (password.length < 8) return res.status(400).json({ success: false, message: "Password must contain at least 8 characters." });

    const users = await readUsers();
    if (users.some((u) => normalizeEmail(u.email) === email)) return res.status(409).json({ success: false, message: "An account with this email already exists." });

    const now = new Date().toISOString();
    const id = users.reduce((max, u) => Math.max(max, Number(u.id) || 0), 0) + 1;
    const user = {
      id, fullName, email, emailVerified: false, phone: "",
      role: "Hospital User", department: "",
      organization: "MEDDENT Benefits Accelerator",
      passwordHash: await bcrypt.hash(password, 12),
      profileImage: null, createdAt: now, updatedAt: now,
    };
    users.push(user);
    await writeUsers(users);
    const safeUser = toPublicUser(user);
    return res.status(201).json({ success: true, status: "success", message: "Account created.", user: safeUser, data: safeUser });
  } catch (error) {
    console.error("Register error:", error);
    return res.status(500).json({ success: false, message: "Unable to create account." });
  }
};

// Login user and send OTP for verification
const loginUser = async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const password = String(req.body.password || "");
    if (!email || !password) return res.status(400).json({ success: false, message: "Email and password are required." });
    const users = await readUsers();
    const user = users.find((u) => normalizeEmail(u.email) === email);
    if (!user || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }
    await sendOtp(user.email);
    return res.status(200).json({
      success: true, status: "otp_sent", message: "Verification code sent to your email.",
      challengeToken: generateOtpChallenge(user.email),
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ success: false, message: "Unable to start login. Check email service settings." });
  }
};

// verify the OTP sent to the user's email and complete login
const verifyLoginOtp = async (req, res) => {
  try {
    const challengeToken = String(req.body.challengeToken || "");
    const otp = String(req.body.otp || "").trim();
    if (!challengeToken || !otp) return res.status(400).json({ success: false, message: "Challenge token and OTP are required." });
    if (!/^\d{6}$/.test(otp)) return res.status(400).json({ success: false, message: "Enter a valid 6-digit OTP." });

    let challenge;
    try { challenge = verifyChallenge(challengeToken, "otp-challenge"); }
    catch { return res.status(401).json({ success: false, message: "OTP challenge is invalid or expired. Please log in again." }); }

    if (!(await verifyOtp(challenge.email, otp))) return res.status(401).json({ success: false, message: "Invalid or expired OTP." });
    const users = await readUsers();
    const user = users.find((u) => normalizeEmail(u.email) === normalizeEmail(challenge.email));
    if (!user) return res.status(404).json({ success: false, message: "User account not found." });

    user.emailVerified = true;
    user.updatedAt = new Date().toISOString();
    await writeUsers(users);
    const safeUser = toPublicUser(user);
    return res.status(200).json({
      success: true, status: "success", message: "Email verified and login successful.",
      accessToken: generateAccessToken(user), user: safeUser, data: safeUser,
    });
  } catch (error) {
    console.error("OTP verification error:", error);
    return res.status(500).json({ success: false, message: "Unable to verify OTP." });
  }
};

// Get the profile of the currently logged-in user
const getProfile = async (req, res) => {
  try {
    const users = await readUsers();
    const user = users.find((u) => String(u.id) === String(req.user.id));
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    const safeUser = toPublicUser(user);
    return res.status(200).json({ success: true, status: "success", user: safeUser, data: safeUser });
  } catch (error) {
    console.error("Get profile error:", error);
    return res.status(500).json({ success: false, message: "Unable to load profile." });
  }
};

// Update the profile
const updateUserProfile = async (req, res) => {
  let uploadedFilePath = req.file?.path;
  try {
    const { fullName, email, phone, role, department, organization, newPassword, confirmPassword } = req.body;
    const users = await readUsers();
    const user = users.find((u) => String(u.id) === String(req.user.id));
    if (!user) return failValidation(req, res, 404, "User not found.");

    if (typeof fullName !== "string" || !fullName.trim() ||
        typeof email !== "string" || !email.trim() ||
        typeof role !== "string" || !role.trim()) {
      return failValidation(req, res, 400, "Full name, email and role are required.");
    }

    const cleanEmail = normalizeEmail(email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return failValidation(req, res, 400, "Please provide a valid email address.");
    }
    if (users.some((u) => String(u.id) !== String(user.id) && normalizeEmail(u.email) === cleanEmail)) {
      return failValidation(req, res, 409, "That email address is already used by another account.");
    }

    if (newPassword || confirmPassword) {
      if (!newPassword || !confirmPassword) return failValidation(req, res, 400, "Enter and confirm the new password.");
      if (String(newPassword).length < 8) return failValidation(req, res, 400, "Password must contain at least 8 characters.");
      if (newPassword !== confirmPassword) return failValidation(req, res, 400, "Passwords do not match.");
      user.passwordHash = await bcrypt.hash(newPassword, 12);
    }

    const oldImage = user.profileImage;
    user.fullName = fullName.trim();
    user.email = cleanEmail;
    user.phone = typeof phone === "string" ? phone.trim() : "";
    user.role = role.trim();
    user.department = typeof department === "string" ? department.trim() : "";
    user.organization = typeof organization === "string" ? organization.trim() : "";
    if (req.file) user.profileImage = `/uploads/profiles/${req.file.filename}`;
    user.updatedAt = new Date().toISOString();

    // Save all text fields and the image URL in the same users.json write.
    await writeUsers(users);
    uploadedFilePath = null;

    // Delete the previous image only after the new profile was saved.
    if (req.file && oldImage && oldImage !== user.profileImage) await deleteUploadedImage(oldImage);

    const safeUser = toPublicUser(user);
    return res.status(200).json({
      success: true, status: "success", message: "User profile updated successfully.",
      user: safeUser, data: safeUser,
    });
  } catch (error) {
    await cleanupNewUpload(uploadedFilePath);
    console.error("Update user profile failed:", {
      message: error.message, code: error.code, stack: error.stack, usersPath: USERS_PATH,
    });
    return res.status(500).json({ success: false, status: "error", message: "Unable to update user profile." });
  }
};

module.exports = { registerUser, loginUser, verifyLoginOtp, getProfile, updateUserProfile, deleteUploadedImage };