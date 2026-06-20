const db = require("../config/db");

// GET ALL RAW MATERIAL IN
const getRawMaterialIn = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        rmi.*,
        rm.material_name,
        mt.material_type_name,
        ms.size_name,
        s.supplier_name
      FROM raw_material_in rmi
      LEFT JOIN raw_material rm ON rmi.material_id = rm.material_id
      LEFT JOIN material_type mt ON rm.material_type_id = mt.material_type_id
      LEFT JOIN material_size ms ON rm.material_size_id = ms.material_size_id
      LEFT JOIN supplier s ON rmi.supplier_id = s.supplier_id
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

// CREATE RAW MATERIAL IN + STOCK UPDATE
const createRawMaterialIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      material_id,
      supplier_id,
      in_date,
      quantity,
      unit_price,
      invoice_no,
    } = req.body;

    const total_price = Number(quantity) * Number(unit_price);

    // 1. INSERT
    const [result] = await connection.query(
      `INSERT INTO raw_material_in
        (material_id, supplier_id, in_date, quantity, unit_price, total_price, invoice_no)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        material_id,
        supplier_id,
        in_date,
        quantity,
        unit_price,
        total_price,
        invoice_no,
      ],
    );

    // 2. STOCK UPDATE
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

// DELETE RAW MATERIAL IN (REAL DELETE)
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

    // DELETE
    await connection.query(`DELETE FROM raw_material_in WHERE raw_in_id = ?`, [
      id,
    ]);

    // STOCK REVERSE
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
      message: "Deleted successfully",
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

// UPDATE RAW MATERIAL IN
const updateRawMaterialIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const { material_id, in_date, quantity, unit_price, invoice_no } = req.body;

    const total_price = Number(quantity) * Number(unit_price);

    // old record
    const [oldRows] = await connection.query(
      `SELECT * FROM raw_material_in WHERE raw_in_id = ?`,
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

    // reverse old stock
    await connection.query(
      `UPDATE raw_material_stock
       SET total_in_qty = total_in_qty - ?,
           current_balance = current_balance - ?
       WHERE material_id = ?`,
      [old.quantity, old.quantity, old.material_id],
    );

    // update record
    await connection.query(
      `UPDATE raw_material_in
       SET material_id = ?,
           supplier_id = ?,
           in_date = ?,
           quantity = ?,
           unit_price = ?,
           total_price = ?,
           invoice_no = ?
       WHERE raw_in_id = ?`,
      [material_id, supplier_id, in_date, quantity, unit_price, total_price, invoice_no, id],
    );

    // apply new stock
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
      message: "Updated successfully",
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to update",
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
