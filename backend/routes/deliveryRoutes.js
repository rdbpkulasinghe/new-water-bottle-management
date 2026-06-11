const express = require("express");
const router = express.Router();

const {
  getDeliveries,
  createDelivery,
  updateDeliveryStatus,
  deleteDelivery,
} = require("../controllers/deliveryController");

// GET ALL
router.get("/", getDeliveries);

// CREATE DELIVERY
router.post("/", createDelivery);

// UPDATE STATUS
router.put("/:id", updateDeliveryStatus);

// DELETE
router.delete("/:id", deleteDelivery);

module.exports = router;
