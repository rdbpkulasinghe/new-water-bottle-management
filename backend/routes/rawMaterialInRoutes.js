const express = require("express");
const router = express.Router();

const {
  getRawMaterialIn,
  createRawMaterialIn,
  deleteRawMaterialIn,
  updateRawMaterialIn,
  exportMonthlyRawMaterialIn,
} = require("../controllers/rawMaterialInController");

// GET ALL
router.get("/", getRawMaterialIn);

//export

router.get("/export", exportMonthlyRawMaterialIn);

// CREATE
router.post("/", createRawMaterialIn);

// DELETE
router.delete("/:id", deleteRawMaterialIn);

//update
router.put("/:id", updateRawMaterialIn);

module.exports = router;
