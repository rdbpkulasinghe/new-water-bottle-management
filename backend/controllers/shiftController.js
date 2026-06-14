const db = require("../config/db");

// GET ALL SHIFTS
const getShifts = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT *
      FROM shift
      WHERE is_active = 1
      ORDER BY shift_id
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch shifts",
    });
  }
};

// GET SHIFT BY ID
const getShiftById = async (req, res) => {
  try {
    const [rows] = await db.query(
      `
      SELECT *
      FROM shift
      WHERE shift_id = ?
      AND is_active = 1
      `,
      [req.params.id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Shift not found",
      });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch shift",
    });
  }
};

// CREATE SHIFT
const createShift = async (req, res) => {
  try {
    const { shift_name, start_time, end_time } = req.body;

    const [result] = await db.query(
      `
      INSERT INTO shift
      (
        shift_name,
        start_time,
        end_time,
        is_active
      )
      VALUES (?, ?, ?, 1)
      `,
      [shift_name, start_time, end_time],
    );

    res.status(201).json({
      success: true,
      message: "Shift created successfully",
      shift_id: result.insertId,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to create shift",
      error: error.message,
    });
  }
};

// UPDATE SHIFT
const updateShift = async (req, res) => {
  try {
    const { shift_name, start_time, end_time } = req.body;

    const [result] = await db.query(
      `
      UPDATE shift
      SET
      shift_name = ?,
      start_time = ?,
      end_time = ?
      WHERE shift_id = ?
      `,
      [shift_name, start_time, end_time, req.params.id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Shift not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Shift updated successfully",
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to update shift",
    });
  }
};

// DELETE SHIFT (SOFT DELETE)
const deleteShift = async (req, res) => {
  try {
    const [result] = await db.query(
      `
      UPDATE shift
      SET is_active = 0
      WHERE shift_id = ?
      `,
      [req.params.id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Shift not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Shift deleted successfully",
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete shift",
    });
  }
};

// RESTORE SHIFT
const restoreShift = async (req, res) => {
  try {
    const [result] = await db.query(
      `
      UPDATE shift
      SET is_active = 1
      WHERE shift_id = ?
      `,
      [req.params.id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Shift not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Shift restored successfully",
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to restore shift",
    });
  }
};

module.exports = {
  getShifts,
  getShiftById,
  createShift,
  updateShift,
  deleteShift,
  restoreShift,
};
