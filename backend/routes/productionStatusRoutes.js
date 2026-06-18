const express = require("express");
const router = express.Router();

const {
  updateProductionStatus,
} = require("../controllers/productionStatusController");

// ✅ ONLY ONE CLEAN ROUTE
router.put("/status/:id", updateProductionStatus);

module.exports = router;