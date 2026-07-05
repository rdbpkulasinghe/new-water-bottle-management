const express = require("express");

const router = express.Router();

const { getMaterialNames } = require("../controllers/materialNameController");

router.get("/", getMaterialNames);

module.exports = router;