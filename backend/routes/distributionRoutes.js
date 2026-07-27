const express = require("express");
const router = express.Router();

const {
  getDistributions,
  createDistribution,
  deleteDistribution,
  exportMonthlyDistribution,
  updateDistribution,
} = require("../controllers/distributionController");

router.get("/", getDistributions);
router.get("/export", exportMonthlyDistribution);
router.post("/", createDistribution);
router.delete("/:id", deleteDistribution);
router.put("/:id", updateDistribution);

module.exports = router;
