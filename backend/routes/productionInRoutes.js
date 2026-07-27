const express = require("express");
const router = express.Router();

const {
  getProductionIn,
  getProductionInById,
  createProductionIn,
  deleteProductionIn,
  updateProductionIn,
  exportMonthlyProduction,
} = require("../controllers/productionInController");

router.get("/", getProductionIn);

router.get("/export", exportMonthlyProduction);

router.get("/:id", getProductionInById);

router.post("/", createProductionIn);

router.delete("/:id", deleteProductionIn);

router.put("/:id", updateProductionIn);

module.exports = router;
