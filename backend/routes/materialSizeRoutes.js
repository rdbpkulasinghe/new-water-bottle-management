const express = require("express");

const router = express.Router();

const { getSizesByType } = require("../controllers/materialSizeController");

router.get("/:typeId", getSizesByType);

module.exports = router;
