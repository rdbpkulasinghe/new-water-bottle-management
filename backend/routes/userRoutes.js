const express = require("express");
const router = express.Router();

const {
  getUsers,
  getUserById,
  createUsers,
  updateUsers,
  deleteUsers,
  restoreUsers,
} = require("../controllers/userController");

// GET ALL
router.get("/", getUsers);

// GET BY ID
router.get("/:id", getUserById);

// CREATE
router.post("/", createUsers);

// UPDATE
router.put("/:id", updateUsers);

// DELETE
router.delete("/:id", deleteUsers);

// RESTORE (if using soft delete)
router.patch("/restore/:id", restoreUsers);

module.exports = router;