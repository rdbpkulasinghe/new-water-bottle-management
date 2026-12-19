
const express = require("express");
const router = express.Router();

const {
  getRawMaterialStock,
  getProductionMaterials,
  getProductionDamageMaterials,
} = require("../controllers/rawMaterialStockController");

router.get("/", getRawMaterialStock);

router.get("/production-materials", getProductionMaterials);

router.get(
  "/production-damage-materials",
  getProductionDamageMaterials
);

module.exports = router;
