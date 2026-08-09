const express = require("express");
const router = express.Router();

const {
  getDistributions,
  createDistribution,
  deleteDistribution,
  exportMonthlyDistribution,
  updateDistribution,
  getFinishedGoodsStock,
} = require("../controllers/distributionController");

router.get("/", getDistributions);
router.get("/export", exportMonthlyDistribution);
router.post("/", createDistribution);
router.delete("/:id", deleteDistribution);
router.put("/:id", updateDistribution);
router.get("/finished-goods-stock", getFinishedGoodsStock);

module.exports = router;
