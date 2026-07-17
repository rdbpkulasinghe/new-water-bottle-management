const db = require("../config/db");

// GET ALL USERS
const getUsers = async (req, res) => {
  try {
    const [rows] = await db.query(
      `
  SELECT 
    users.user_id,
    users.username,
    users.email,
    users.role_id,
    roles.role_name,
    users.is_active,
    users.created_at
  FROM users
  LEFT JOIN roles ON users.role_id = roles.role_id
  ORDER BY users.user_id DESC
  `,
    );

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};

// GET SINGLE USER
const getUserById = async (req, res) => {
  try {
    const [rows] = await db.query(
      `
SELECT 
  users.user_id,
  users.username,
  users.email,
  users.role_id,
  roles.role_name,
  users.is_active,
  users.created_at
FROM users
LEFT JOIN roles ON users.role_id = roles.role_id
WHERE users.user_id = ?
`,
      [req.params.id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch user",
    });
  }
};

// CREATE USER
const bcrypt = require("bcryptjs");

const createUsers = async (req, res) => {
  try {
    const { username, email, password, role_id, is_active } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.query(
      `
      INSERT INTO users
      (username, email, password, role_id, is_active)
      VALUES (?, ?, ?, ?, ?)
      `,
      [username, email, hashedPassword, role_id, is_active],
    );

    res.status(201).json({
      success: true,
      message: "User created successfully",
      user_id: result.insertId,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to create user",
    });
  }
};

// UPDATE USER
const updateUsers = async (req, res) => {
  try {
    const { username, email, password, role_id, is_active } = req.body;

    let hashedPassword = null;

    if (password) {
      hashedPassword = await bcrypt.hash(password, 10);
    }

    if (password) {
      await db.query(
        `
        UPDATE users
        SET username=?,email=?,password=?,role_id=?,is_active=?
        WHERE user_id=?
        `,
        [username, email, hashedPassword, role_id, is_active, req.params.id],
      );
    } else {
      await db.query(
        `
        UPDATE users
        SET username=?,email=?,role_id=?,is_active=?
        WHERE user_id=?
        `,
        [username, email, role_id, is_active, req.params.id],
      );
    }

    res.json({
      success: true,
      message: "User updated successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to update user",
    });
  }
};

// DELETE USER (soft delete like supplier)
const deleteUsers = async (req, res) => {
  try {
    const [result] = await db.query(
      "UPDATE users SET is_active = 0 WHERE user_id = ?",
      [req.params.id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to delete user",
    });
  }
};

// RESTORE USER
const restoreUsers = async (req, res) => {
  try {
    const [result] = await db.query(
      "UPDATE users SET is_active = 1 WHERE user_id = ?",
      [req.params.id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "User restored successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to restore user",
    });
  }
};

module.exports = {
  getUsers,
  getUserById,
  createUsers,
  updateUsers,
  deleteUsers,
  restoreUsers,
};
