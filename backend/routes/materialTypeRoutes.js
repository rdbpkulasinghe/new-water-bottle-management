const express = require("express");

const router = express.Router();

const { getMaterialTypes } = require("../controllers/materialTypeController");

router.get("/", getMaterialTypes);

module.exports = router;
