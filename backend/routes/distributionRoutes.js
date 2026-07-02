const express = require("express");
const router = express.Router();

const {
  getDistributions,
  createDistribution,
  deleteDistribution,
} = require("../controllers/distributionController");

router.get("/", getDistributions);
router.post("/", createDistribution);
router.delete("/:id", deleteDistribution);

module.exports = router;
