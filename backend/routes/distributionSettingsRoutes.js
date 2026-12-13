const express = require("express");
const router = express.Router();

const {
  getDistributionSettings,
  updateDistributionSettings,
} = require("../controllers/distributionSettingsController");

router.get("/", getDistributionSettings);
router.put("/", updateDistributionSettings);

module.exports = router;