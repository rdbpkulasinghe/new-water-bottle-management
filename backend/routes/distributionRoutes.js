const express = require("express");
const router = express.Router();

const {
  getDistributions,
  createDistribution,
  deleteDistribution,
  exportMonthlyDistribution,
} = require("../controllers/distributionController");

router.get("/", getDistributions);
router.get("/export", exportMonthlyDistribution);
router.post("/", createDistribution);
router.delete("/:id", deleteDistribution);

module.exports = router;
