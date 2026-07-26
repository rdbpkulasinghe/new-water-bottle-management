const express = require("express");

const router = express.Router();

const {
  getPayments,
  createPayment,
  updatePayment,
} = require("../controllers/paymentController");

router.get("/", getPayments);

router.post("/", createPayment);

router.put("/:id", updatePayment);

module.exports = router;
