
const express = require("express");

const router = express.Router();

const {
  createDamage,
  createDistributionDamage,
  getDamageByProductionIn,
  updateDamageReplacementStatus,
  getAllDamage,
} = require("../controllers/damageController");

// CREATE PRODUCTION DAMAGE
router.post("/", createDamage);

// CREATE DISTRIBUTION DAMAGE
router.post("/distribution", createDistributionDamage);

// GET DAMAGE BY PRODUCTION IN ID
router.get("/production-in/:prod_in_id", getDamageByProductionIn);

// UPDATE REPLACEMENT STATUS
router.put("/:damage_id/replacement-status", updateDamageReplacementStatus);

// GET ALL DAMAGE RECORDS
router.get("/all", getAllDamage);


module.exports = router;
