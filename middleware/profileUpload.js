const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const uploadDirectory = path.join(__dirname, "..", "public", "uploads", "profiles");
fs.mkdirSync(uploadDirectory, { recursive: true });

const extensions = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDirectory),
  filename: (_req, file, callback) => {
    const extension = extensions[file.mimetype];
    if (!extension) return callback(new Error("Only JPG, PNG and WEBP images are allowed."));
    callback(null, `profile-${Date.now()}${extension}`);
  },
});

const fileFilter = (_req, file, callback) => {
  if (!extensions[file.mimetype]) return callback(new Error("Only JPG, PNG and WEBP images are allowed."));
  callback(null, true);
};

const profileUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

module.exports = { profileUpload, uploadDirectory };