const express = require("express");

const router = express.Router();

const {
  createDamage,
} = require("../controllers/damageController");

// CREATE DAMAGE
router.post("/", createDamage);

module.exports = router;