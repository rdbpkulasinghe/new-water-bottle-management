const express = require("express");

const router = express.Router();

const {
  getShifts,
  getShiftById,
  createShift,
  updateShift,
  deleteShift,
  restoreShift,
} = require("../controllers/shiftController");

router.get("/", getShifts);

router.put("/restore/:id", restoreShift);

router.get("/:id", getShiftById);

router.post("/", createShift);

router.put("/:id", updateShift);

router.delete("/:id", deleteShift);

module.exports = router;
