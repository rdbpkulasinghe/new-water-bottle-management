const express = require("express");
const router = express.Router();

const {
  createLorry,
  getLorries,
  updateLorry,
  deleteLorry,
  getAvailableLoadingStock,
  saveLorryLoading,
  getLorryOperators,
  getLorryAssignedOperator,
  assignLorryOperator,
  getLorryOperatorHistory,
  getMyAssignedLorry,
  getLorryStock,
  getLorryDistributionStock,
  createLorryDistribution,
  getMyLorryDistributions,
  getMyLorryInvoices,
  getMyLorryDistributionById,
  updateMyLorryDistribution,
  getMyLorryPayments,
  updateMyLorryPayment,
  deleteMyLorryDistribution,
  createLorryShopReturn,
  getMyLorryPendingPayments,

} = require("../controllers/lorryController");

router.post("/create", createLorry);

router.get("/", getLorries);

router.put("/update/:id", updateLorry);

router.delete("/delete/:id", deleteLorry);

router.get("/loading-stock", getAvailableLoadingStock);

router.post("/load", saveLorryLoading);

router.get("/operators", getLorryOperators);

router.get("/:id/assigned-operator", getLorryAssignedOperator);

router.put("/:id/assign-operator", assignLorryOperator);

router.get("/:id/operator-history", getLorryOperatorHistory);

router.get("/my-lorry/:user_id", getMyAssignedLorry);

router.get("/stock", getLorryStock);

router.get("/distribution-stock", getLorryDistributionStock);

router.post("/distribute", createLorryDistribution);

router.get("/my-distributions", getMyLorryDistributions);

router.get("/my-invoices", getMyLorryInvoices);

router.get("/my-distributions/:id", getMyLorryDistributionById);

router.put("/my-distributions/:id", updateMyLorryDistribution);

router.get("/my-payments", getMyLorryPayments);

router.put("/my-payments/:id", updateMyLorryPayment);

router.delete("/my-distributions/:id", deleteMyLorryDistribution);

router.post("/shop-return", createLorryShopReturn);

router.get("/my-pending-payments", getMyLorryPendingPayments);

module.exports = router;
