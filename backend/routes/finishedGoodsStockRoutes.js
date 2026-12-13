const express = require("express");
const router = express.Router();

const {
  getFinishedGoodsStock,
  getAvailableProducts,
  getBatchWiseStock,
} = require("../controllers/finishedGoodsStockController");

router.get("/", getFinishedGoodsStock);
router.get("/batch-wise", getBatchWiseStock);

module.exports = router;
