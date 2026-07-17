const express = require("express");

const router = express.Router();

const {
  getSuppliers,
  getAllSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  restoreSupplier,
} = require("../controllers/supplierController");

router.get("/all", getAllSuppliers);

router.get("/", getSuppliers);

router.get("/:id", getSupplierById);

router.post("/", createSupplier);

router.put("/:id", updateSupplier);

router.delete("/:id", deleteSupplier);

router.put("/restore/:id", restoreSupplier);

module.exports = router;
