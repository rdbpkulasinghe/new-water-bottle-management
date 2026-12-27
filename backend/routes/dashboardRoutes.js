const express = require("express");

const router = express.Router();

const {
  todayProduction,
  rawMaterialStock,
  finishedGoodsStock,
  todayDistribution,
  todayProductionOut,
  productionOverview,
  recentDistributions,
  financialSummary,
  salesBySource,
  creditToCollect,
  chequesToCollect,
  overduePayments,
  lorryCreditToCollect,
  lorryChequesToCollect,
  lorryOverduePayments,
} = require("../controllers/dashboardController");

router.get("/today-production", todayProduction);

router.get("/raw-material-stock", rawMaterialStock);

router.get("/finished-stock", finishedGoodsStock);

router.get("/today-distribution", todayDistribution);

router.get("/today-production-out", todayProductionOut);

router.get("/productionOverview", productionOverview);

router.get("/recent-distributions", recentDistributions);

router.get("/financial-summary", financialSummary);

router.get("/sales-by-source", salesBySource);

router.get("/credit-to-collect", creditToCollect);

router.get("/overdue-payments", overduePayments);

router.get("/cheques-to-collect", chequesToCollect);

router.get("/lorry/credit-to-collect", lorryCreditToCollect);

router.get("/lorry/cheques-to-collect", lorryChequesToCollect);

router.get("/lorry/overdue-payments", lorryOverduePayments);

module.exports = router;
