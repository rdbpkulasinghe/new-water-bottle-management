const express = require("express");
const router = express.Router();

const {
  startProduction,
  completeProduction,
  cancelProduction,
} = require("../controllers/productionStatusController");

router.put("/:id/start", startProduction);
router.put("/:id/complete", completeProduction);
router.put("/:id/cancel", cancelProduction);

module.exports = router;
