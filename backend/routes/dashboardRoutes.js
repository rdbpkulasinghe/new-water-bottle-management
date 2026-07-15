const express = require("express");

const router = express.Router();

const {
  todayProduction,
  rawMaterialStock,
  finishedGoodsStock,
  todayDistribution,
  todayProductionOut,
} = require("../controllers/dashboardController");

router.get("/today-production", todayProduction);

router.get("/raw-material-stock", rawMaterialStock);

router.get("/finished-stock", finishedGoodsStock);

router.get("/today-distribution", todayDistribution);
router.get("/today-production-out", todayProductionOut);

module.exports = router;
