const express = require("express");
const router = express.Router();

const {
  getProductionIn,
  getProductionInById,
  createProductionIn,
  deleteProductionIn,
} = require("../controllers/productionInController");

router.get("/", getProductionIn);
router.get("/:id", getProductionInById);
router.post("/", createProductionIn);
router.delete("/:id", deleteProductionIn);

module.exports = router;
