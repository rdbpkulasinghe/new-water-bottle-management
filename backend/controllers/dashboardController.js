const db = require("../config/db");

// =====================================================
// TODAY PRODUCTION IN
// =====================================================

const todayProduction = async (req, res) => {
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

      WHERE DATE(pi.in_date) = CURDATE()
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

// =====================================================
// TODAY PRODUCTION OUT
// =====================================================

const todayProductionOut = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        po.prod_out_id,
        po.prod_in_id,
        po.out_date,
        po.out_quantity,
        po.remarks,
        po.product_type,

        -- REMAINING QUANTITY
        CASE

          -- LABEL
          WHEN po.product_type = 1 THEN
          (
            (
              SELECT COALESCE(SUM(out_quantity), 0)
              FROM production_out
              WHERE prod_in_id = po.prod_in_id
              AND product_type = 2
              AND is_active = 1
            )
            -
            (
              SELECT COALESCE(SUM(out_quantity), 0)
              FROM production_out
              WHERE prod_in_id = po.prod_in_id
              AND product_type = 1
              AND is_active = 1
            )
          )

          -- BOTTLE
          WHEN po.product_type = 2 THEN
          (
            pi.target_quantity -
            (
              SELECT COALESCE(SUM(out_quantity), 0)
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

// =====================================================
// RAW MATERIAL STOCK
// =====================================================

const rawMaterialStock = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        COUNT(*) AS total_items,
        SUM(current_balance) AS total_stock
      FROM raw_material_stock
    `);

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

// =====================================================
// FINISHED GOODS STOCK
// =====================================================

const finishedGoodsStock = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        COUNT(*) AS total_products,
        SUM(current_balance) AS total_balance
      FROM finished_goods
    `);

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

// =====================================================
// TODAY DISTRIBUTION
// =====================================================

const todayDistribution = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        COUNT(DISTINCT d.distribution_id) AS total_orders,
        COALESCE(SUM(di.quantity), 0) AS total_quantity

      FROM distribution d

      LEFT JOIN distribution_items di
        ON d.distribution_id = di.distribution_id
        AND di.is_active = 1

      WHERE DATE(d.distribution_date) = CURDATE()
      AND d.is_active = 1
    `);

    res.json(rows[0]);
  } catch (err) {
    console.log(err);

    res.status(500).json({
      message: err.message,
    });
  }
};

// =====================================================
// PRODUCTION OVERVIEW
// =====================================================

const productionOverview = async (req, res) => {
  try {
    const { filter = "weekly" } = req.query;

    // =====================================================
    // VALIDATE FILTER
    // =====================================================

    if (!["weekly", "monthly"].includes(filter)) {
      return res.status(400).json({
        success: false,
        message: "Invalid filter",
      });
    }

    // =====================================================
    // DATE RANGE
    // =====================================================

    let startDate;

    if (filter === "monthly") {
      // Current month's first day
      const now = new Date();

      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      // Last 7 days including today
      const now = new Date();

      startDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 6,
      );
    }

    // =====================================================
    // FORMAT DATE
    // =====================================================

    const formatDate = (date) => {
      const year = date.getFullYear();

      const month = String(date.getMonth() + 1).padStart(2, "0");

      const day = String(date.getDate()).padStart(2, "0");

      return `${year}-${month}-${day}`;
    };

    const startDateString = formatDate(startDate);

    // =====================================================
    // PRODUCTION IN
    // =====================================================

    const [productionIn] = await db.query(
      `
      SELECT
        DATE(in_date) AS production_date,
        COALESCE(SUM(target_quantity), 0) AS quantity

      FROM production_in

      WHERE is_active = 1
      AND DATE(in_date) >= ?

      GROUP BY DATE(in_date)

      ORDER BY production_date ASC
      `,
      [startDateString],
    );

    // =====================================================
    // PRODUCTION OUT
    // =====================================================

    const [productionOut] = await db.query(
      `
      SELECT
        DATE(out_date) AS production_date,
        COALESCE(SUM(out_quantity), 0) AS quantity

      FROM production_out

      WHERE is_active = 1
      AND DATE(out_date) >= ?

      GROUP BY DATE(out_date)

      ORDER BY production_date ASC
      `,
      [startDateString],
    );

    // =====================================================
    // CREATE MAP
    // =====================================================

    const dataMap = {};

    productionIn.forEach((row) => {
      const date = formatDate(new Date(row.production_date));

      if (!dataMap[date]) {
        dataMap[date] = {
          date,
          production_in: 0,
          production_out: 0,
        };
      }

      dataMap[date].production_in = Number(row.quantity);
    });

    productionOut.forEach((row) => {
      const date = formatDate(new Date(row.production_date));

      if (!dataMap[date]) {
        dataMap[date] = {
          date,
          production_in: 0,
          production_out: 0,
        };
      }

      dataMap[date].production_out = Number(row.quantity);
    });

    // =====================================================
    // FILL MISSING DATES
    // =====================================================

    const today = new Date();

    const chartData = [];

    const currentDate = new Date(startDate);

    while (currentDate <= today) {
      const date = formatDate(currentDate);

      chartData.push(
        dataMap[date] || {
          date,
          production_in: 0,
          production_out: 0,
        },
      );

      currentDate.setDate(currentDate.getDate() + 1);
    }

    // =====================================================
    // RESPONSE
    // =====================================================

    res.status(200).json({
      success: true,
      filter,
      data: chartData,
    });
  } catch (error) {
    console.error("productionOverview ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch production overview",
      error: error.message,
    });
  }
};

//today dist
// =====================================================
// RECENT DISTRIBUTIONS
// =====================================================

const recentDistributions = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        d.distribution_id,
        d.distribution_date,

        i.invoice_number,

        c.customer_name,

        COALESCE(SUM(di.quantity), 0) AS total_quantity

      FROM distribution d

      LEFT JOIN distribution_items di
        ON d.distribution_id = di.distribution_id
        AND di.is_active = 1

      LEFT JOIN customer c
        ON d.customer_id = c.customer_id

      LEFT JOIN invoice i
        ON d.distribution_id = i.distribution_id

      WHERE d.is_active = 1

      GROUP BY
        d.distribution_id,
        d.distribution_date,
        i.invoice_number,
        c.customer_name

      ORDER BY d.distribution_id DESC

      LIMIT 5
    `);

    res.json({
      success: true,
      data: rows,
    });
  } catch (err) {
    console.error("recentDistributions ERROR:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  todayProduction,
  todayProductionOut,
  rawMaterialStock,
  finishedGoodsStock,
  todayDistribution,
  productionOverview,
  recentDistributions,
};
