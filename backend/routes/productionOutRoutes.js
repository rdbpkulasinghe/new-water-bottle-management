const express = require("express");
const router = express.Router();

const {
  getProductionOut,
  createProductionOut,
  updateProductionOut,
  deleteProductionOut,
  exportMonthlyProductionOut,
} = require("../controllers/productionOutController");

router.get("/", getProductionOut);
router.get("/export", exportMonthlyProductionOut);
router.post("/", createProductionOut);
router.put("/:id", updateProductionOut);
router.delete("/:id", deleteProductionOut);
module.exports = router;
