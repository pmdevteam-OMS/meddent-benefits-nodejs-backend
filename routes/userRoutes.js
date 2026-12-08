const express = require("express");
const {
  registerUser, loginUser, verifyLoginOtp, getProfile, updateUserProfile,
} = require("../controllers/userController");
const authMiddleware = require("../middleware/authMiddleware");
const { profileUpload } = require("../middleware/profileUpload");

const router = express.Router();

function handleProfileUpload(req, res, next) {
  profileUpload.single("profileImage")(req, res, (error) => {
    if (error) {
      const message = error.code === "LIMIT_FILE_SIZE"
        ? "Profile image must be 5 MB or smaller."
        : error.message || "Profile image upload failed.";
      return res.status(400).json({ success: false, status: "error", message });
    }
    next();
  });
}

// Public authentication routes
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/verify-otp", verifyLoginOtp);

// Protected user routes
router.get("/profile", authMiddleware, getProfile);
router.put("/profile", authMiddleware, handleProfileUpload, updateUserProfile);

module.exports = router;