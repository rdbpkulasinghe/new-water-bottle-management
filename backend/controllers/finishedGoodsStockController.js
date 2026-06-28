const db = require("../config/db");

// =======================================
// GET ALL FINISHED GOODS STOCK
// =======================================
const getFinishedGoodsStock = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        f.stock_id,
        f.product_id,
        p.product_name,
        p.size,
        f.out_quantity,
        f.current_balance,
        f.created_at,
        f.updated_at
      FROM finished_goods_stock f
      LEFT JOIN products p
        ON f.product_id = p.product_id
      ORDER BY f.stock_id DESC
    `);

    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getFinishedGoodsStock,
};
