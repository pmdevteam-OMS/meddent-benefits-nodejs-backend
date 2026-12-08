const express = require("express");

const {
    startBenefitsAutomation,
    getBenefitsStatus,
} = require("../controllers/benefitsController");

const router = express.Router();

router.post("/start", startBenefitsAutomation);
router.get("/status", getBenefitsStatus);

module.exports = router;