const express = require("express");
const router = express.Router();

const {
  getFinishedGoodsStock,
} = require("../controllers/finishedGoodsStockController");

router.get("/", getFinishedGoodsStock);

module.exports = router;
