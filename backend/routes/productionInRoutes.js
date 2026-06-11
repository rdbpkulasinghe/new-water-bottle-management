const express = require("express");
const router = express.Router();

const {
  getProductionIn,
  createProductionIn,
  deleteProductionIn,
} = require("../controllers/productionInController");

router.get("/", getProductionIn);
router.post("/", createProductionIn);
router.delete("/:id", deleteProductionIn);

module.exports = router;
