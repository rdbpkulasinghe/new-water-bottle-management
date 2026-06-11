const express = require("express");
const router = express.Router();

const {
  getRawMaterialIn,
  createRawMaterialIn,
  deleteRawMaterialIn,
} = require("../controllers/rawMaterialInController");

// GET ALL
router.get("/", getRawMaterialIn);

// CREATE
router.post("/", createRawMaterialIn);

// DELETE
router.delete("/:id", deleteRawMaterialIn);

module.exports = router;
