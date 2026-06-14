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
      WHERE rmi.is_active = 1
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

    const [result] = await connection.query(
      `INSERT INTO raw_material_in
      (material_id, in_date, quantity, unit_price, total_price, is_active)
      VALUES (?, ?, ?, ?, ?, 1)`,
      [material_id, in_date, quantity, unit_price, total_price],
    );

    const [stock] = await connection.query(
      `SELECT * FROM raw_material_stock WHERE material_id = ?`,
      [material_id],
    );

    if (stock.length === 0) {
      await connection.query(
        `INSERT INTO raw_material_stock
        (material_id, total_in_qty, total_issue_qty, current_balance)
        VALUES (?, ?, 0, ?)`,
        [material_id, quantity, quantity],
      );
    } else {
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

    // ❌ REMOVE HARD DELETE
    // ✔ SOFT DELETE instead
    await connection.query(
      `UPDATE raw_material_in SET is_active = 0 WHERE raw_in_id = ?`,
      [id],
    );

    // Adjust stock (same logic but ONLY if needed)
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
      message: "Soft deleted and stock updated",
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

//update

const updateRawMaterialIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const { material_id, in_date, quantity, unit_price } = req.body;

    const total_price = quantity * unit_price;

    // 1. Get old record
    const [oldRows] = await connection.query(
      `SELECT * FROM raw_material_in WHERE raw_in_id = ? AND is_active = 1`,
      [id],
    );

    if (oldRows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Record not found",
      });
    }

    const old = oldRows[0];

    // 2. Reverse OLD stock
    await connection.query(
      `UPDATE raw_material_stock
       SET total_in_qty = total_in_qty - ?,
           current_balance = current_balance - ?
       WHERE material_id = ?`,
      [old.quantity, old.quantity, old.material_id],
    );

    // 3. Update raw_material_in
    await connection.query(
      `UPDATE raw_material_in
       SET material_id = ?,
           in_date = ?,
           quantity = ?,
           unit_price = ?,
           total_price = ?
       WHERE raw_in_id = ?`,
      [material_id, in_date, quantity, unit_price, total_price, id],
    );

    // 4. Apply NEW stock
    const [stock] = await connection.query(
      `SELECT * FROM raw_material_stock WHERE material_id = ?`,
      [material_id],
    );

    if (stock.length === 0) {
      await connection.query(
        `INSERT INTO raw_material_stock
        (material_id, total_in_qty, total_issue_qty, current_balance)
        VALUES (?, ?, 0, ?)`,
        [material_id, quantity, quantity],
      );
    } else {
      await connection.query(
        `UPDATE raw_material_stock
         SET total_in_qty = total_in_qty + ?,
             current_balance = current_balance + ?
         WHERE material_id = ?`,
        [quantity, quantity, material_id],
      );
    }

    await connection.commit();

    res.status(200).json({
      success: true,
      message: "Updated successfully and stock adjusted",
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to update record",
    });
  } finally {
    connection.release();
  }
};

module.exports = {
  getRawMaterialIn,
  createRawMaterialIn,
  deleteRawMaterialIn,
  updateRawMaterialIn,
};
