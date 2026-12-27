const db = require("../config/db");

// GET all filling records
const getFillings = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        f.filling_id,
        f.customer_id,
        c.customer_name,
        f.product_id,
        p.size,
        f.quantity,
        f.filling_date,
        f.status,
        f.remarks,
        f.created_at,
        f.updated_at
      FROM filling f
      LEFT JOIN customer c
        ON f.customer_id = c.customer_id
      LEFT JOIN products p
        ON f.product_id = p.product_id
      
      WHERE f.is_active = 1
ORDER BY f.filling_id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.error("Get Fillings Error:", error);
    res.status(500).json({
      message: "Failed to get filling records",
      error: error.message,
    });
  }
};

// GET filling by ID
const getFillingById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      `
      SELECT
        f.filling_id,
        f.customer_id,
        c.customer_name,
        f.product_id,
        p.size,
        f.quantity,
        f.filling_date,
        f.status,
        f.remarks,
        f.created_at,
        f.updated_at
      FROM filling f
      LEFT JOIN customer c
        ON f.customer_id = c.customer_id
      LEFT JOIN products p
        ON f.product_id = p.product_id
      WHERE f.filling_id = ?
AND f.is_active = 1
LIMIT 1
    `,
      [id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Filling record not found",
      });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.error("Get Filling By ID Error:", error);
    res.status(500).json({
      message: "Failed to get filling record",
      error: error.message,
    });
  }
};

// CREATE filling
const createFilling = async (req, res) => {
  try {
    const { customer_id, product_id, quantity, filling_date, remarks } =
      req.body;

    if (!customer_id) {
      return res.status(400).json({
        message: "Customer is required",
      });
    }

    if (!product_id) {
      return res.status(400).json({
        message: "Product is required",
      });
    }

    if (!quantity || quantity <= 0) {
      return res.status(400).json({
        message: "Quantity must be greater than 0",
      });
    }

    if (!filling_date) {
      return res.status(400).json({
        message: "Filling date is required",
      });
    }

    const [result] = await db.query(
      `
      INSERT INTO filling
      (
        customer_id,
        product_id,
        quantity,
        filling_date,
        status,
        remarks
      )
      VALUES (?, ?, ?, ?, 'PENDING', ?)
      `,
      [customer_id, product_id, quantity, filling_date, remarks || null],
    );

    const [rows] = await db.query(
      `
      SELECT
        f.filling_id,
        f.customer_id,
        c.customer_name,
        f.product_id,
        p.size,
        f.quantity,
        f.filling_date,
        f.status,
        f.remarks
      FROM filling f
      LEFT JOIN customer c
        ON f.customer_id = c.customer_id
      LEFT JOIN products p
        ON f.product_id = p.product_id
      WHERE f.filling_id = ?
      `,
      [result.insertId],
    );

    res.status(201).json({
      message: "Filling record created successfully",
      data: rows[0],
    });
  } catch (error) {
    console.error("Create Filling Error:", error);
    res.status(500).json({
      message: "Failed to create filling record",
      error: error.message,
    });
  }
};

// UPDATE filling
const updateFilling = async (req, res) => {
  try {
    const { id } = req.params;

    const { customer_id, product_id, quantity, filling_date, remarks } =
      req.body;

    const [existing] = await db.query(
      `SELECT * FROM filling 
   WHERE filling_id = ? AND is_active = 1`,
      [id],
    );

    if (existing.length === 0) {
      return res.status(404).json({
        message: "Filling record not found",
      });
    }

    if (existing[0].status === "COMPLETED") {
      return res.status(400).json({
        message: "Completed filling cannot be updated",
      });
    }

    await db.query(
      `
  UPDATE filling
  SET
    customer_id = ?,
    product_id = ?,
    quantity = ?,
    filling_date = ?,
    remarks = ?
  WHERE filling_id = ? AND is_active = 1
  `,
      [customer_id, product_id, quantity, filling_date, remarks || null, id],
    );

    res.status(200).json({
      message: "Filling record updated successfully",
    });
  } catch (error) {
    console.error("Update Filling Error:", error);
    res.status(500).json({
      message: "Failed to update filling record",
      error: error.message,
    });
  }
};

// UPDATE filling status
const updateFillingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = ["PENDING", "IN_PROGRESS", "COMPLETED"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid filling status",
      });
    }

    const [result] = await db.query(
      `
  UPDATE filling
  SET status = ?
  WHERE filling_id = ? AND is_active = 1
  `,
      [status, id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Filling record not found",
      });
    }

    res.status(200).json({
      message: "Filling status updated successfully",
    });
  } catch (error) {
    console.error("Update Filling Status Error:", error);
    res.status(500).json({
      message: "Failed to update filling status",
      error: error.message,
    });
  }
};

// DELETE filling
// DELETE filling (Soft Delete)
const deleteFilling = async (req, res) => {
  try {
    const { id } = req.params;

    const [existing] = await db.query(
      `SELECT status, is_active FROM filling WHERE filling_id = ?`,
      [id],
    );

    if (existing.length === 0 || existing[0].is_active === 0) {
      return res.status(404).json({
        message: "Filling record not found",
      });
    }

    if (existing[0].status !== "PENDING") {
      return res.status(400).json({
        message: "Only PENDING filling records can be deleted",
      });
    }

    await db.query(`UPDATE filling SET is_active = 0 WHERE filling_id = ?`, [
      id,
    ]);

    res.status(200).json({
      message: "Filling record deleted successfully",
    });
  } catch (error) {
    console.error("Delete Filling Error:", error);
    res.status(500).json({
      message: "Failed to delete filling record",
      error: error.message,
    });
  }
};

module.exports = {
  getFillings,
  getFillingById,
  createFilling,
  updateFilling,
  updateFillingStatus,
  deleteFilling,
};
