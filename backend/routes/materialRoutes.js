const express = require("express");

const router = express.Router();

const {
  getMaterials,
  getMaterialById,
  addMaterial,
  updateMaterial,
  deleteMaterial,
} = require("../controllers/materialController");

router.get("/", getMaterials);

router.get("/:id", getMaterialById);

router.post("/", addMaterial);

router.put("/:id", updateMaterial);

router.delete("/:id", deleteMaterial);

module.exports = router;
