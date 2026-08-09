const db = require("../config/db");

const getFinishedGoodsStock = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        f.stock_id,
        f.product_id,
        p.product_name,
        p.size,

        f.label_material_id,
        f.label_type,
        f.customer_id,

        CASE
          WHEN f.customer_id IS NULL THEN 'Company'
          ELSE c.customer_name
        END AS owner_name,

        f.out_quantity,
        f.current_balance,
        f.created_at,
        f.updated_at

      FROM finished_goods_stock f

      LEFT JOIN products p
        ON f.product_id = p.product_id

      LEFT JOIN customer c
        ON f.customer_id = c.customer_id

      ORDER BY f.stock_id DESC
    `);

    res.json(rows);
  } catch (err) {
    console.log(err);

    res.status(500).json({
      message: err.message,
    });
  }
};

module.exports = {
  getFinishedGoodsStock,
};
