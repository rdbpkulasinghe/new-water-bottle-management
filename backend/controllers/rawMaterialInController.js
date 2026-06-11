const db = require("../config/db");

// GET ALL RAW MATERIAL IN
const getRawMaterialIn = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        rmi.*,
        rm.material_name,
        rm.material_type
      FROM raw_material_in rmi
      LEFT JOIN raw_material rm
      ON rmi.material_id = rm.material_id
      ORDER BY rmi.raw_in_id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch raw material in",
    });
  }
};

// CREATE RAW MATERIAL IN + AUTO STOCK UPDATE
const createRawMaterialIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { material_id, in_date, quantity, unit_price } = req.body;

    const total_price = quantity * unit_price;

    // 1. Insert raw_material_in
    const [result] = await connection.query(
      `INSERT INTO raw_material_in
      (material_id, in_date, quantity, unit_price, total_price)
      VALUES (?, ?, ?, ?, ?)`,
      [material_id, in_date, quantity, unit_price, total_price],
    );

    // 2. Check stock exists
    const [stock] = await connection.query(
      `SELECT * FROM raw_material_stock WHERE material_id = ?`,
      [material_id],
    );

    if (stock.length === 0) {
      // CREATE STOCK ROW
      await connection.query(
        `INSERT INTO raw_material_stock
        (material_id, total_in_qty, total_issue_qty, current_balance)
        VALUES (?, ?, 0, ?)`,
        [material_id, quantity, quantity],
      );
    } else {
      // UPDATE STOCK ROW
      await connection.query(
        `UPDATE raw_material_stock
         SET total_in_qty = total_in_qty + ?,
             current_balance = current_balance + ?
         WHERE material_id = ?`,
        [quantity, quantity, material_id],
      );
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: "Raw material added and stock updated",
      id: result.insertId,
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to create raw material in",
    });
  } finally {
    connection.release();
  }
};

// DELETE RAW MATERIAL IN + STOCK ADJUST
const deleteRawMaterialIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    // 1. Get record first
    const [rows] = await connection.query(
      `SELECT * FROM raw_material_in WHERE raw_in_id = ?`,
      [id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Record not found",
      });
    }

    const record = rows[0];

    // 2. Delete record
    await connection.query(`DELETE FROM raw_material_in WHERE raw_in_id = ?`, [
      id,
    ]);

    // 3. Update stock
    await connection.query(
      `UPDATE raw_material_stock
       SET total_in_qty = total_in_qty - ?,
           current_balance = current_balance - ?
       WHERE material_id = ?`,
      [record.quantity, record.quantity, record.material_id],
    );

    await connection.commit();

    res.status(200).json({
      success: true,
      message: "Deleted and stock updated",
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete record",
    });
  } finally {
    connection.release();
  }
};

module.exports = {
  getRawMaterialIn,
  createRawMaterialIn,
  deleteRawMaterialIn,
};
