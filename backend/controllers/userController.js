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

// CREATE LORRY OPERATOR
const createLorryOperator = async (req, res) => {
  let connection;

  try {
    const { username, email, password, lorry_id } = req.body;

    if (!username || !email || !password || !lorry_id) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const hashedPassword = await bcrypt.hash(password, 10);

    const [userResult] = await connection.query(
      `INSERT INTO users
       (username, email, password, role_id, is_active)
       VALUES (?, ?, ?, 4, 1)`,
      [username, email, hashedPassword]
    );

    await connection.query(
      `INSERT INTO lorry_operator_assignment
       (user_id, lorry_id)
       VALUES (?, ?)`,
      [userResult.insertId, lorry_id]
    );

    await connection.commit();

    res.status(201).json({
      success: true,
      message: "Lorry Operator created successfully",
    });

  } catch (error) {
    if (connection) await connection.rollback();

    console.log(error);

    res.status(400).json({
      message: "Failed to create Lorry Operator",
    });

  } finally {
    if (connection) connection.release();
  }
};


// GET LORRY OPERATORS
const getLorryOperators = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        u.user_id,
        u.username,
        u.email,
        u.is_active,
        l.lorry_id,
        l.lorry_number
      FROM users u
      LEFT JOIN lorry_operator_assignment a
        ON u.user_id = a.user_id
      LEFT JOIN lorry l
        ON a.lorry_id = l.lorry_id
      WHERE u.role_id = 4
      ORDER BY u.user_id DESC
    `);

    res.status(200).json(rows);

  } catch (error) {
    console.log(error);
    res.status(500).json({
      message: "Failed to fetch Lorry Operators",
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
  createLorryOperator,
  getLorryOperators,
};
