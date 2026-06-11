const db = require("../config/db");

//
// GET ALL PRODUCTION IN
//
const getProductionIn = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT *
      FROM production_in
      ORDER BY prod_in_id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch production in",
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
      `SELECT * FROM production_in_detail WHERE prod_in_id = ?`,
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

    const { in_date, shift, operator_name, remarks, items } = req.body;

    // 1. Insert production header
    const [result] = await connection.query(
      `INSERT INTO production_in
      (in_date, shift, operator_name, remarks)
      VALUES (?, ?, ?, ?)`,
      [in_date, shift, operator_name, remarks],
    );

    const prod_in_id = result.insertId;

    // 2. Loop items
    for (let item of items) {
      const { bottle_size, label_type, lid_type, handle_type, quantity } = item;

      // Insert production detail
      await connection.query(
        `INSERT INTO production_in_detail
        (prod_in_id, bottle_size, label_type, lid_type, handle_type, quantity)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [prod_in_id, bottle_size, label_type, lid_type, handle_type, quantity],
      );

      // 3. Check finished goods stock
      const [stock] = await connection.query(
        `SELECT * FROM finished_goods_stock
         WHERE bottle_size=? AND label_type=? AND lid_type=? AND handle_type=?`,
        [bottle_size, label_type, lid_type, handle_type],
      );

      if (stock.length === 0) {
        // CREATE STOCK
        await connection.query(
          `INSERT INTO finished_goods_stock
          (bottle_size, label_type, lid_type, handle_type, in_quantity, out_quantity, current_balance)
          VALUES (?, ?, ?, ?, ?, 0, ?)`,
          [bottle_size, label_type, lid_type, handle_type, quantity, quantity],
        );
      } else {
        // UPDATE STOCK
        await connection.query(
          `UPDATE finished_goods_stock
           SET in_quantity = in_quantity + ?,
               current_balance = current_balance + ?
           WHERE bottle_size=? AND label_type=? AND lid_type=? AND handle_type=?`,
          [quantity, quantity, bottle_size, label_type, lid_type, handle_type],
        );
      }
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: "Production created successfully",
      prod_in_id,
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to create production",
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

    // Get details first
    const [details] = await connection.query(
      `SELECT * FROM production_in_detail WHERE prod_in_id = ?`,
      [id],
    );

    if (details.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Production not found",
      });
    }

    // Reverse stock
    for (let item of details) {
      await connection.query(
        `UPDATE finished_goods_stock
         SET in_quantity = in_quantity - ?,
             current_balance = current_balance - ?
         WHERE bottle_size=? AND label_type=? AND lid_type=? AND handle_type=?`,
        [
          item.quantity,
          item.quantity,
          item.bottle_size,
          item.label_type,
          item.lid_type,
          item.handle_type,
        ],
      );
    }

    // Delete details + header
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
      message: "Production deleted and stock reversed",
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete production",
    });
  } finally {
    connection.release();
  }
};

module.exports = {
  getProductionIn,
  getProductionInById,
  createProductionIn,
  deleteProductionIn,
};
