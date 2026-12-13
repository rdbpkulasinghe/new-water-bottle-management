
const express = require("express");
const router = express.Router();

const {
  getBatchNumberSettings,
  updateBatchNumberSettings,
} = require("../controllers/batchNumberSettingsController");

// Get current settings
router.get("/", getBatchNumberSettings);

// Save settings
router.put("/", updateBatchNumberSettings);

module.exports = router;
