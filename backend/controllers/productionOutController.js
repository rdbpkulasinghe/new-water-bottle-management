const db = require("../config/db");

const getProductionOut = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        po.prod_out_id,
        po.prod_in_id,
        po.out_date,
        po.remarks,
        po.product_type,
        po.out_quantity,
        po.created_at,
        pi.in_date,
        pi.target_quantity,

        -- ✅ ADD THIS (USED + REMAINING LOGIC)
        (
          SELECT SUM(out_quantity)
          FROM production_out
          WHERE prod_in_id = po.prod_in_id
        ) AS used_quantity,

        (
          pi.target_quantity -
          (
            SELECT SUM(out_quantity)
            FROM production_out
            WHERE prod_in_id = po.prod_in_id
          )
        ) AS remaining_quantity

      FROM production_out po
      LEFT JOIN production_in pi
        ON po.prod_in_id = pi.prod_in_id
      ORDER BY po.prod_out_id DESC
    `);

    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const createProductionOut = async (req, res) => {
  try {
    const {
      prod_in_id,
      product_type,
      out_quantity,
      out_date,
      remarks,
    } = req.body;

    // 1. Get target
    const [rows] = await db.query(
      "SELECT target_quantity FROM production_in WHERE prod_in_id = ?",
      [prod_in_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Production IN not found" });
    }

    const target = Number(rows[0].target_quantity);

    // 2. Get already used quantity (IMPORTANT FIX)
    const [usedRows] = await db.query(
      "SELECT SUM(out_quantity) AS usedQty FROM production_out WHERE prod_in_id = ?",
      [prod_in_id]
    );

    const usedQty = Number(usedRows[0].usedQty || 0);

    // 3. Validate total
    const newTotal = usedQty + Number(out_quantity);

    if (newTotal > target) {
      return res.status(400).json({
        message: `Limit exceeded! Remaining: ${target - usedQty}`,
      });
    }

    // 4. Insert
    await db.query(
      `INSERT INTO production_out
      (prod_in_id, product_type, out_quantity, out_date, remarks)
      VALUES (?, ?, ?, ?, ?)`,
      [prod_in_id, product_type, out_quantity, out_date, remarks]
    );

    res.json({ success: true });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const updateProductionOut = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      prod_in_id,
      product_type,
      out_quantity,
      out_date,
      remarks,
    } = req.body;

    // 1. Get target
    const [rows] = await db.query(
      "SELECT target_quantity FROM production_in WHERE prod_in_id = ?",
      [prod_in_id]
    );

    const target = Number(rows[0].target_quantity);

    // 2. Get used excluding current record
    const [usedRows] = await db.query(
      `SELECT SUM(out_quantity) AS usedQty
       FROM production_out
       WHERE prod_in_id = ? AND prod_out_id != ?`,
      [prod_in_id, id]
    );

    const usedQty = Number(usedRows[0].usedQty || 0);

    // 3. Validate
    const newTotal = usedQty + Number(out_quantity);

    if (newTotal > target) {
      return res.status(400).json({
        message: `Limit exceeded! Remaining: ${target - usedQty}`,
      });
    }

    // 4. Update
    await db.query(
      `UPDATE production_out
       SET
         prod_in_id=?,
         out_date=?,
         remarks=?,
         product_type=?,
         out_quantity=?
       WHERE prod_out_id=?`,
      [
        prod_in_id,
        out_date,
        remarks,
        product_type,
        out_quantity,
        id,
      ]
    );

    res.json({ success: true });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};


const deleteProductionOut = async (req, res) => {
  try {
    const { id } = req.params;

    await db.query(
      `DELETE FROM production_out WHERE prod_out_id=?`,
      [id],
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getProductionOut,
  createProductionOut,
  updateProductionOut,
  deleteProductionOut,
};