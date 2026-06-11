const db = require("../config/db");

//
// GET ALL PRODUCTION OUT
//
const getProductionOut = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT *
      FROM production_out
      ORDER BY prod_out_id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch production out",
    });
  }
};

//
// GET SINGLE PRODUCTION OUT (with details)
//
const getProductionOutById = async (req, res) => {
  try {
    const { id } = req.params;

    const [header] = await db.query(
      `SELECT * FROM production_out WHERE prod_out_id = ?`,
      [id],
    );

    if (header.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Production out not found",
      });
    }

    const [details] = await db.query(
      `SELECT * FROM production_out_detail WHERE prod_out_id = ?`,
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
      message: "Failed to fetch production out",
    });
  }
};

//
// CREATE PRODUCTION OUT + STOCK DEDUCTION
//
const createProductionOut = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { out_date, shift, remarks, items } = req.body;

    // 1. Insert header
    const [result] = await connection.query(
      `INSERT INTO production_out
      (out_date, shift, remarks)
      VALUES (?, ?, ?)`,
      [out_date, shift, remarks],
    );

    const prod_out_id = result.insertId;

    // 2. Loop items
    for (let item of items) {
      const { bottle_size, label_type, lid_type, handle_type, quantity, rate } =
        item;

      const total = quantity * rate;

      // Insert detail
      await connection.query(
        `INSERT INTO production_out_detail
        (prod_out_id, bottle_size, label_type, lid_type, handle_type, quantity, rate, total)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          prod_out_id,
          bottle_size,
          label_type,
          lid_type,
          handle_type,
          quantity,
          rate,
          total,
        ],
      );

      // 3. Get stock
      const [stock] = await connection.query(
        `SELECT * FROM finished_goods_stock
         WHERE bottle_size=? AND label_type=? AND lid_type=? AND handle_type=?`,
        [bottle_size, label_type, lid_type, handle_type],
      );

      if (stock.length === 0) {
        throw new Error(`Stock not found for ${bottle_size} - ${label_type}`);
      }

      const currentStock = stock[0].current_balance;

      // 4. Check availability
      if (currentStock < quantity) {
        throw new Error(
          `Insufficient stock for ${bottle_size} - available: ${currentStock}, required: ${quantity}`,
        );
      }

      // 5. Update stock (DEDUCT)
      await connection.query(
        `UPDATE finished_goods_stock
         SET out_quantity = out_quantity + ?,
             current_balance = current_balance - ?
         WHERE bottle_size=? AND label_type=? AND lid_type=? AND handle_type=?`,
        [quantity, quantity, bottle_size, label_type, lid_type, handle_type],
      );
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: "Production out created successfully",
      prod_out_id,
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message || "Failed to create production out",
    });
  } finally {
    connection.release();
  }
};

//
// DELETE PRODUCTION OUT + REVERSE STOCK
//
const deleteProductionOut = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    // 1. Get details
    const [details] = await connection.query(
      `SELECT * FROM production_out_detail WHERE prod_out_id = ?`,
      [id],
    );

    if (details.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Production out not found",
      });
    }

    // 2. Reverse stock
    for (let item of details) {
      await connection.query(
        `UPDATE finished_goods_stock
         SET out_quantity = out_quantity - ?,
             current_balance = current_balance + ?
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

    // 3. Delete details + header
    await connection.query(
      `DELETE FROM production_out_detail WHERE prod_out_id = ?`,
      [id],
    );

    await connection.query(`DELETE FROM production_out WHERE prod_out_id = ?`, [
      id,
    ]);

    await connection.commit();

    res.status(200).json({
      success: true,
      message: "Production out deleted and stock restored",
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete production out",
    });
  } finally {
    connection.release();
  }
};

module.exports = {
  getProductionOut,
  getProductionOutById,
  createProductionOut,
  deleteProductionOut,
};
