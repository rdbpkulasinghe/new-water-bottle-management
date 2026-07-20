const express = require("express");

const router = express.Router();

const {
  getRawMaterialStock,
  getProductionMaterials,
} = require("../controllers/rawMaterialStockController");

router.get("/", getRawMaterialStock);
router.get("/production-materials", getProductionMaterials);

module.exports = router;