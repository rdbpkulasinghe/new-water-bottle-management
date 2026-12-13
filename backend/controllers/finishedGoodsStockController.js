const db = require("../config/db");

const getFinishedGoodsStock = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT *
      FROM (
        -- COMPANY STOCK: Aggregate all batches by product
        SELECT
          CONCAT('MAIN-', MIN(m.stock_id)) AS stock_id,
          m.product_id,
          p.product_name,
          p.size,
          NULL AS filling_id,
          NULL AS label_material_id,
          NULL AS label_type,
          NULL AS customer_id,
          'Company' AS owner_name,
          SUM(m.quantity_out) AS out_quantity,
          SUM(m.current_balance) AS current_balance,
          MAX(m.created_at) AS created_at,
          MAX(m.updated_at) AS updated_at
        FROM main_stock m
        LEFT JOIN products p
          ON m.product_id = p.product_id
        GROUP BY
          m.product_id,
          p.product_name,
          p.size

        UNION ALL

        -- CUSTOMER AND FILLING STOCK: Keep existing records
        SELECT
          f.stock_id,
          f.product_id,
          p.product_name,
          p.size,
          f.filling_id,
          f.label_material_id,
          f.label_type,
          f.customer_id,
          CASE
            WHEN f.filling_id IS NOT NULL THEN 'Filling'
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
        WHERE
          f.filling_id IS NOT NULL
          OR f.customer_id IS NOT NULL
      ) AS stock_data
      ORDER BY updated_at DESC
    `);

    res.json(rows);
  } catch (err) {
    console.log("getFinishedGoodsStock ERROR:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// ======================================
// GET BATCH-WISE STOCK FOR DISTRIBUTION
// ======================================
const getBatchWiseStock = async (req, res) => {
  try {
    const [mainStock] = await db.query(`
      SELECT
        m.stock_id,
        m.product_id,
        p.product_name,
        p.size,
        m.batch_number,
        m.current_balance,
        NULL AS customer_id,
        NULL AS filling_id,
        'Company' AS owner_name,
        'COMPANY' AS stock_type,
        m.created_at
      FROM main_stock m
      LEFT JOIN products p
        ON m.product_id = p.product_id
      WHERE m.current_balance > 0
    `);

    const [otherStock] = await db.query(`
      SELECT
        f.stock_id,
        f.product_id,
        p.product_name,
        p.size,
        f.batch_number,
        f.current_balance,
        f.customer_id,
        f.filling_id,
        CASE
          WHEN f.filling_id IS NOT NULL THEN 'Filling'
          ELSE c.customer_name
        END AS owner_name,
        CASE
          WHEN f.filling_id IS NOT NULL THEN 'FILLING'
          ELSE 'CUSTOMER'
        END AS stock_type,
        f.created_at
      FROM finished_goods_stock f
      LEFT JOIN products p
        ON f.product_id = p.product_id
      LEFT JOIN customer c
        ON f.customer_id = c.customer_id
      WHERE
        f.current_balance > 0
        AND (
          f.filling_id IS NOT NULL
          OR f.customer_id IS NOT NULL
        )
    `);

    res.json([...mainStock, ...otherStock]);
  } catch (err) {
    console.log("getBatchWiseStock ERROR:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

module.exports = {
  getFinishedGoodsStock,getBatchWiseStock,
};