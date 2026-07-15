const db = require("../config/db");

// TODAY PRODUCTION IN
exports.todayProduction = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        pi.prod_in_id,
        pi.in_date,

        s.shift_name,

        u.username AS operator_name,

        p.product_name,
        p.size,

        pi.target_quantity


      FROM production_in pi


      LEFT JOIN shift s
        ON pi.shift_id = s.shift_id


      LEFT JOIN users u
        ON pi.operator_id = u.user_id


      LEFT JOIN products p
        ON pi.product_id = p.product_id


      WHERE DATE(pi.in_date)=CURDATE()
      AND pi.is_active = 1


      ORDER BY pi.prod_in_id DESC

    `);

    res.json(rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: error.message,
    });
  }
};

//today P out
// TODAY PRODUCTION OUT DETAILS
exports.todayProductionOut = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        po.prod_out_id,
        po.prod_in_id,
        po.out_date,
        po.out_quantity,
        po.remarks,
        po.product_type,

        -- remaining
        CASE

        WHEN po.product_type = 1 THEN
        (
          (
            SELECT COALESCE(SUM(out_quantity),0)
            FROM production_out
            WHERE prod_in_id = po.prod_in_id
            AND product_type = 2
            AND is_active = 1
          )
          -
          (
            SELECT COALESCE(SUM(out_quantity),0)
            FROM production_out
            WHERE prod_in_id = po.prod_in_id
            AND product_type = 1
            AND is_active = 1
          )
        )


        WHEN po.product_type = 2 THEN
        (
          pi.target_quantity -
          (
            SELECT COALESCE(SUM(out_quantity),0)
            FROM production_out
            WHERE prod_in_id = po.prod_in_id
            AND product_type = 2
            AND is_active = 1
          )
        )


        ELSE 0

        END AS remaining_quantity


      FROM production_out po


      LEFT JOIN production_in pi
      ON po.prod_in_id = pi.prod_in_id


      WHERE DATE(po.out_date) = CURDATE()
      AND po.is_active = 1


      ORDER BY po.prod_out_id DESC

    `);

    res.json(rows);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

// RAW MATERIAL STOCK
exports.rawMaterialStock = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        COUNT(*) total_items,
        SUM(current_balance) total_stock
      FROM raw_material_stock
    `);

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

// FINISHED GOODS STOCK

exports.finishedGoodsStock = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        COUNT(*) total_products,
        SUM(current_balance) total_balance
      FROM finished_goods
    `);

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

// TODAY DISTRIBUTION

exports.todayDistribution = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        COUNT(*) total_orders,
        SUM(quantity) total_quantity
      FROM deliveries
      WHERE DATE(delivery_date)=CURDATE()
    `);

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};
