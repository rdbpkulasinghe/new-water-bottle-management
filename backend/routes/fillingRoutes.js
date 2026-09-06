const express = require("express");

const {
  getFillings,
  getFillingById,
  createFilling,
  updateFilling,
  updateFillingStatus,
  deleteFilling,
} = require("../controllers/fillingController");

const router = express.Router();

// GET all fillings
router.get("/", getFillings);

// GET filling by ID
router.get("/:id", getFillingById);

// CREATE filling
router.post("/", createFilling);

// UPDATE filling
router.put("/:id", updateFilling);

// UPDATE filling status
router.patch("/:id/status", updateFillingStatus);

// DELETE filling
router.delete("/:id", deleteFilling);

module.exports = router;
