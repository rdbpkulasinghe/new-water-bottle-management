const express = require("express");
const router = express.Router();

const {
  getRawMaterialIn,
  createRawMaterialIn,
  deleteRawMaterialIn,
  updateRawMaterialIn,
} = require("../controllers/rawMaterialInController");

// GET ALL
router.get("/", getRawMaterialIn);

// CREATE
router.post("/", createRawMaterialIn);

// DELETE
router.delete("/:id", deleteRawMaterialIn);

//update
router.put("/:id", updateRawMaterialIn);

module.exports = router;
