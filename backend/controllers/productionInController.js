const db = require("../config/db");

const getProductionIn = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        pi.*,
        s.shift_name,
        s.start_time,
        s.end_time,
        u.username AS operator_name
      FROM production_in pi
      LEFT JOIN shift s ON pi.shift_id = s.shift_id
      LEFT JOIN users u ON pi.operator_id = u.user_id
      WHERE pi.is_active = 1
      ORDER BY pi.prod_in_id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.error("getProductionInById ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch production",
      error: error.message,
    });
  }
};

//
// GET SINGLE PRODUCTION IN (with details)
//
const getProductionInById = async (req, res) => {
  try {
    const { id } = req.params;

    const [header] = await db.query(
      `SELECT * FROM production_in WHERE prod_in_id = ?`,
      [id],
    );

    if (header.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Production not found",
      });
    }

    const [details] = await db.query(
      `
    SELECT 
    pd.*,
    rm.material_name,
    rm.unit,
    rm.unit_price,
    rm.material_type_id,
    rm.material_size_id
  FROM production_in_detail pd
  LEFT JOIN raw_material rm 
    ON pd.material_id = rm.material_id
  WHERE pd.prod_in_id = ?
  `,
      [id],
    );

    res.status(200).json({
      header: header[0],
      details,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch production",
    });
  }
};

//
// CREATE PRODUCTION IN + AUTO STOCK UPDATE
//
const createProductionIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      in_date,
      shift_id,
      operator_id,
      remarks,
      items,
      target_material_id,
      target_quantity,
    } = req.body;

    // 1. Insert production header
    const [result] = await connection.query(
      `INSERT INTO production_in
      (in_date, shift_id, operator_id, remarks, target_material_id, target_quantity)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        in_date,
        shift_id,
        operator_id,
        remarks,
        target_material_id,
        target_quantity,
      ],
    );

    const prod_in_id = result.insertId;

    // 2. Loop items
    for (let item of items) {
      const { material_id, quantity } = item;

      // 3. Insert detail
      await connection.query(
        `INSERT INTO production_in_detail
        (prod_in_id, material_id, quantity)
        VALUES (?, ?, ?)`,
        [prod_in_id, material_id, quantity],
      );

      // 4. CHECK STOCK
      const [stock] = await connection.query(
        `SELECT * FROM raw_material_stock WHERE material_id = ?`,
        [material_id],
      );

      if (stock.length === 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Stock not found for material_id ${material_id}`,
        });
      }

      const currentStock = stock[0].current_balance;

      // 5. CHECK ENOUGH STOCK
      if (currentStock < quantity) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Not enough stock for material_id ${material_id}`,
        });
      }

      // 6. REDUCE STOCK
      await connection.query(
        `UPDATE raw_material_stock
         SET total_issue_qty = total_issue_qty + ?,
             current_balance = current_balance - ?
         WHERE material_id = ?`,
        [quantity, quantity, material_id],
      );
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: "Production created and stock updated successfully",
      prod_in_id,
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to create production",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

//
// DELETE PRODUCTION IN + REVERSE STOCK
//
const deleteProductionIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const [details] = await connection.query(
      `SELECT * FROM production_in_detail WHERE prod_in_id = ?`,
      [id],
    );

    if (details.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Production not found",
      });
    }

    await connection.query(
      `DELETE FROM production_in_detail WHERE prod_in_id = ?`,
      [id],
    );

    await connection.query(`DELETE FROM production_in WHERE prod_in_id = ?`, [
      id,
    ]);

    await connection.commit();

    res.status(200).json({
      success: true,
      message: "Production deleted successfully",
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete production",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

// UPDATE STATUS (SIMPLE FIX)
const STATUS_FLOW = {
  PENDING: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

const updateProductionStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const [rows] = await db.query(
    `SELECT status FROM production_in WHERE prod_in_id = ?`,
    [id],
  );

  if (!rows.length) return res.status(404).json({ message: "Not found" });

  const current = rows[0].status;

  const allowed = STATUS_FLOW[current]?.includes(status);

  if (!allowed) {
    return res.status(400).json({
      message: `Invalid transition: ${current} → ${status}`,
    });
  }

  await db.query(`UPDATE production_in SET status = ? WHERE prod_in_id = ?`, [
    status,
    id,
  ]);

  res.json({ success: true });
};

module.exports = {
  getProductionIn,
  getProductionInById,
  createProductionIn,
  deleteProductionIn,
  updateProductionStatus,
};
