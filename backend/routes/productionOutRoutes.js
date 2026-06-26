const express = require("express");
const router = express.Router();

const {
  getProductionOut,
  createProductionOut,
  updateProductionOut,
  deleteProductionOut,
} = require("../controllers/productionOutController");

router.get("/", getProductionOut);
router.post("/", createProductionOut);
router.put("/:id", updateProductionOut);
router.delete("/:id", deleteProductionOut);

module.exports = router;