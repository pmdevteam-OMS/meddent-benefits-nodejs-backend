const express = require("express");

const healthRoutes = require("./healthRoutes");
const benefitsRoutes = require("./benefitsRoutes");
const userRoutes = require("./userRoutes");

const router = express.Router();

// API routes
router.use("/health", healthRoutes);
router.use("/benefits", benefitsRoutes);
router.use("/user", userRoutes);

module.exports = router;