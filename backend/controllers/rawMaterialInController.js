const db = require("../config/db");

// GET ALL RAW MATERIAL IN
const getRawMaterialIn = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        rmi.*,
        rm.material_name,
        mt.material_type_name,
        ms.size_name
      FROM raw_material_in rmi
      LEFT JOIN raw_material rm ON rmi.material_id = rm.material_id
      LEFT JOIN material_type mt ON rm.material_type_id = mt.material_type_id
      LEFT JOIN material_size ms ON rm.material_size_id = ms.material_size_id
      WHERE rmi.is_active = 1
      ORDER BY rmi.raw_in_id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch raw material in",
      error: error.message,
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

    // 1. Insert IN record
    const [result] = await connection.query(
      `INSERT INTO raw_material_in
      (material_id, in_date, quantity, unit_price, total_price, is_active)
      VALUES (?, ?, ?, ?, ?, 1)`,
      [material_id, in_date, quantity, unit_price, total_price],
    );

    // 2. Update stock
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
      message: "Material In created successfully",
      id: result.insertId,
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to create material in",
      error: error.message,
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
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Record not found",
      });
    }

    const record = rows[0];

    // soft delete
    await connection.query(
      `UPDATE raw_material_in SET is_active = 0 WHERE raw_in_id = ?`,
      [id],
    );

    // stock adjust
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
      message: "Soft deleted successfully",
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete",
      error: error.message,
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
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Record not found",
      });
    }

    const old = oldRows[0];

    // 2. Reverse old stock
    await connection.query(
      `UPDATE raw_material_stock
       SET total_in_qty = total_in_qty - ?,
           current_balance = current_balance - ?
       WHERE material_id = ?`,
      [old.quantity, old.quantity, old.material_id],
    );

    // 3. Update record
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

    // 4. Apply new stock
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
      error: error.message,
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
