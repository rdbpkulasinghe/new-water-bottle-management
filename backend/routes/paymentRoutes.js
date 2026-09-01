const express = require("express");

const router = express.Router();

const {
  getPayments,
  createPayment,
  updatePayment,
  deletePayment,
  exportMonthlyPayments,
} = require("../controllers/paymentController");

router.get("/", getPayments);

router.post("/", createPayment);

router.put("/:id", updatePayment);

router.delete("/:id", deletePayment);

router.get("/export/monthly", exportMonthlyPayments);

module.exports = router;
