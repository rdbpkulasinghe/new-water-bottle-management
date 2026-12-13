const express = require("express");
const router = express.Router();
const verifyToken = require("../middleware/authMiddleware");
const roleMiddleware = require("../middleware/roleMiddleware");

const {
  getUsers,
  getUserById,
  createUsers,
  updateUsers,
  deleteUsers,
  restoreUsers,
  createLorryOperator,
  getLorryOperators,
} = require("../controllers/userController");

// LORRY OPERATORS
router.get("/lorry-operators", verifyToken, roleMiddleware("admin"), getLorryOperators);

router.post("/lorry-operators/create", verifyToken, roleMiddleware("admin"), createLorryOperator);

// GET ALL
router.get("/", getUsers);

// GET BY ID
router.get("/:id", getUserById);

// CREATE
router.post("/", verifyToken, roleMiddleware("admin"), createUsers);

router.put("/:id", verifyToken, roleMiddleware("admin"), updateUsers);

router.delete("/:id", verifyToken, roleMiddleware("admin"), deleteUsers);

// RESTORE (if using soft delete)
router.patch("/restore/:id", restoreUsers);

module.exports = router;
