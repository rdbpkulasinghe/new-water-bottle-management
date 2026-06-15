const express = require("express");

const router = express.Router();

const {
  getRawMaterialStock,
} = require("../controllers/rawMaterialStockController");

router.get("/", getRawMaterialStock);

module.exports = router;
