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
// CREDIT TO COLLECT - TODAY
// =====================================================

const creditToCollect = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        p.payment_id,
        p.distribution_id,
        p.payment_status,
        p.payment_method,
        p.credit_due_date,
        p.remarks,

        i.invoice_number,
        i.grand_total,

        c.customer_name,

        d.distribution_date

      FROM payments p

      INNER JOIN distribution d
        ON p.distribution_id = d.distribution_id

      LEFT JOIN invoice i
        ON d.distribution_id = i.distribution_id
        AND i.is_active = 1

      LEFT JOIN customer c
        ON d.customer_id = c.customer_id

      WHERE p.is_active = 1
        AND d.is_active = 1
        AND p.payment_status = 'PENDING'
        AND p.payment_method = 'CREDIT'
        AND p.credit_due_date = CURDATE()

      ORDER BY p.credit_due_date ASC
    `);

    res.status(200).json({
      success: true,
      data: rows,
    });

  } catch (error) {
    console.error("creditToCollect ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// =====================================================
// FINANCIAL SUMMARY
// =====================================================

const financialSummary = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        (
          SELECT COALESCE(SUM(di.quantity * di.unit_price), 0)
          FROM distribution_items di
          INNER JOIN distribution d
            ON di.distribution_id = d.distribution_id
          WHERE di.is_active = 1
            AND d.is_active = 1
            AND DATE(d.distribution_date) = CURDATE()
        ) AS today_sales,

        (
          SELECT COALESCE(SUM(di.quantity * di.unit_price), 0)
          FROM distribution_items di
          INNER JOIN distribution d
            ON di.distribution_id = d.distribution_id
          WHERE di.is_active = 1
            AND d.is_active = 1
            AND YEAR(d.distribution_date) = YEAR(CURDATE())
            AND MONTH(d.distribution_date) = MONTH(CURDATE())
        ) AS monthly_sales,

        (
          SELECT COALESCE(SUM(di.quantity * di.unit_price), 0)
          FROM distribution_items di
          INNER JOIN distribution d
            ON di.distribution_id = d.distribution_id
          WHERE di.is_active = 1
            AND d.is_active = 1
        ) AS total_sales,

        (
          SELECT COALESCE(SUM(i.grand_total), 0)
          FROM payments p
          INNER JOIN distribution d
            ON p.distribution_id = d.distribution_id
          INNER JOIN invoice i
            ON d.distribution_id = i.distribution_id
            AND i.is_active = 1
          WHERE p.is_active = 1
            AND d.is_active = 1
            AND p.payment_status = 'PENDING'
        ) AS pending_amount,

        (
          SELECT COALESCE(SUM(i.grand_total), 0)
          FROM payments p
          INNER JOIN distribution d
            ON p.distribution_id = d.distribution_id
          INNER JOIN invoice i
            ON d.distribution_id = i.distribution_id
            AND i.is_active = 1
          WHERE p.is_active = 1
            AND d.is_active = 1
            AND p.payment_status = 'PAID'
            AND DATE(p.paid_date) = CURDATE()
        ) AS today_collections
    `);

    res.json({
      success: true,
      data: rows[0],
    });
  } catch (error) {
    console.error("financialSummary ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================================
// SALES BY SOURCE - FACTORY & LORRIES
// =====================================================

const salesBySource = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        x.lorry_id,

        CASE
          WHEN x.lorry_id IS NULL THEN 'Factory'
          ELSE COALESCE(
            l.lorry_name,
            l.lorry_number,
            CONCAT('Lorry ', x.lorry_id)
          )
        END AS source_name,

        COALESCE(l.lorry_number, 'Factory') AS lorry_number,

        -- All-time sales
        COALESCE(SUM(x.sales_amount), 0) AS total_sales,

        -- All-time pending
        COALESCE(
          SUM(
            CASE
              WHEN pay.payment_status = 'PENDING'
              THEN x.sales_amount
              ELSE 0
            END
          ), 0
        ) AS pending_amount,

        -- All-time paid
        COALESCE(
          SUM(
            CASE
              WHEN pay.payment_status = 'PAID'
              THEN x.sales_amount
              ELSE 0
            END
          ), 0
        ) AS paid_amount,

        -- Today's invoices created today
        COALESCE(
          SUM(
            CASE
              WHEN DATE(d.created_at) = CURDATE()
              THEN x.sales_amount
              ELSE 0
            END
          ), 0
        ) AS today_sales,

        -- Invoices paid today (including previous invoices)
        COALESCE(
          SUM(
            CASE
              WHEN today_pay.paid_today = 1
              THEN x.sales_amount
              ELSE 0
            END
          ), 0
        ) AS today_paid,

        -- Today's invoices which are still pending
        COALESCE(
          SUM(
            CASE
              WHEN DATE(d.created_at) = CURDATE()
                AND pay.payment_status = 'PENDING'
              THEN x.sales_amount
              ELSE 0
            END
          ), 0
        ) AS today_pending

      FROM (
        SELECT
          di.distribution_id,
          di.lorry_id,
          SUM(di.quantity * di.unit_price) AS sales_amount
        FROM distribution_items di
        WHERE di.is_active = 1
        GROUP BY
          di.distribution_id,
          di.lorry_id
      ) x

      INNER JOIN distribution d
        ON x.distribution_id = d.distribution_id
        AND d.is_active = 1

      LEFT JOIN lorry l
        ON x.lorry_id = l.lorry_id
        AND l.is_active = 1

      -- Existing all-time payment status
      LEFT JOIN (
        SELECT
          distribution_id,
          MAX(payment_status) AS payment_status
        FROM payments
        WHERE is_active = 1
        GROUP BY distribution_id
      ) pay
        ON d.distribution_id = pay.distribution_id

      -- Check whether an invoice has a PAID payment today
      LEFT JOIN (
        SELECT
          distribution_id,
          MAX(
            CASE
              WHEN payment_status = 'PAID'
                AND paid_date = CURDATE()
              THEN 1
              ELSE 0
            END
          ) AS paid_today
        FROM payments
        WHERE is_active = 1
        GROUP BY distribution_id
      ) today_pay
        ON d.distribution_id = today_pay.distribution_id

      GROUP BY
        x.lorry_id,
        l.lorry_name,
        l.lorry_number

      ORDER BY total_sales DESC
    `);

    res.json({
      success: true,
      data: rows,
    });

  } catch (error) {
    console.error("salesBySource ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const chequesToCollect = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        p.payment_id,
        p.distribution_id,
        p.payment_status,
        p.payment_method,
        p.cheque_no,
        p.cheque_date,
        p.cheque_due_date,
        p.remarks,
        i.invoice_number,
        i.grand_total,
        c.customer_name,
        d.distribution_date
      FROM payments p
      INNER JOIN distribution d
        ON p.distribution_id = d.distribution_id
      LEFT JOIN invoice i
        ON d.distribution_id = i.distribution_id
        AND i.is_active = 1
      LEFT JOIN customer c
        ON d.customer_id = c.customer_id
      WHERE p.is_active = 1
        AND d.is_active = 1
        AND p.payment_status = 'PENDING'
        AND p.payment_method = 'CHEQUE'
        AND p.cheque_due_date = CURDATE()
      ORDER BY p.cheque_due_date ASC
    `);

    res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("chequesToCollect ERROR:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const overduePayments = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        p.payment_id,
        p.distribution_id,
        p.payment_status,
        p.payment_method,
        p.cheque_no,
        p.cheque_due_date,
        p.credit_due_date,
        p.remarks,
        i.invoice_number,
        i.grand_total,
        c.customer_name,
        d.distribution_date,

        CASE
          WHEN p.payment_method = 'CREDIT'
            THEN p.credit_due_date
          WHEN p.payment_method = 'CHEQUE'
            THEN p.cheque_due_date
        END AS due_date

      FROM payments p
      INNER JOIN distribution d
        ON p.distribution_id = d.distribution_id
      LEFT JOIN invoice i
        ON d.distribution_id = i.distribution_id
        AND i.is_active = 1
      LEFT JOIN customer c
        ON d.customer_id = c.customer_id

      WHERE p.is_active = 1
        AND d.is_active = 1
        AND p.payment_status = 'PENDING'
        AND (
          (p.payment_method = 'CREDIT'
            AND p.credit_due_date < CURDATE())
          OR
          (p.payment_method = 'CHEQUE'
            AND p.cheque_due_date < CURDATE())
        )

      ORDER BY due_date ASC
    `);

    res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("overduePayments ERROR:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// =====================================================
// LORRY OPERATOR - CREDIT TO COLLECT
// =====================================================

const lorryCreditToCollect = async (req, res) => {
  try {
    const { lorry_id } = req.query;

    if (!lorry_id || !Number.isInteger(Number(lorry_id))) {
      return res.status(400).json({
        success: false,
        message: "Valid lorry_id is required",
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        p.payment_id,
        p.distribution_id,
        p.payment_status,
        p.payment_method,
        p.credit_due_date,
        p.remarks,
        i.invoice_number,
        i.grand_total,
        c.customer_name,
        d.distribution_date

      FROM payments p

      INNER JOIN distribution d
        ON p.distribution_id = d.distribution_id

      LEFT JOIN invoice i
        ON d.distribution_id = i.distribution_id
        AND i.is_active = 1

      LEFT JOIN customer c
        ON d.customer_id = c.customer_id

      WHERE p.is_active = 1
        AND d.is_active = 1
        AND p.payment_status = 'PENDING'
        AND p.payment_method = 'CREDIT'
        AND p.credit_due_date = CURDATE()

        AND EXISTS (
          SELECT 1
          FROM distribution_items di
          WHERE di.distribution_id = d.distribution_id
            AND di.lorry_id = ?
            AND di.is_active = 1
        )

      ORDER BY p.credit_due_date ASC
      `,
      [Number(lorry_id)]
    );

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("lorryCreditToCollect ERROR:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// =====================================================
// LORRY OPERATOR - CHEQUES TO COLLECT
// =====================================================

const lorryChequesToCollect = async (req, res) => {
  try {
    const { lorry_id } = req.query;

    if (!lorry_id || !Number.isInteger(Number(lorry_id))) {
      return res.status(400).json({
        success: false,
        message: "Valid lorry_id is required",
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        p.payment_id,
        p.distribution_id,
        p.payment_status,
        p.payment_method,
        p.cheque_no,
        p.cheque_date,
        p.cheque_due_date,
        p.remarks,
        i.invoice_number,
        i.grand_total,
        c.customer_name,
        d.distribution_date

      FROM payments p

      INNER JOIN distribution d
        ON p.distribution_id = d.distribution_id

      LEFT JOIN invoice i
        ON d.distribution_id = i.distribution_id
        AND i.is_active = 1

      LEFT JOIN customer c
        ON d.customer_id = c.customer_id

      WHERE p.is_active = 1
        AND d.is_active = 1
        AND p.payment_status = 'PENDING'
        AND p.payment_method = 'CHEQUE'
        AND p.cheque_due_date = CURDATE()

        AND EXISTS (
          SELECT 1
          FROM distribution_items di
          WHERE di.distribution_id = d.distribution_id
            AND di.lorry_id = ?
            AND di.is_active = 1
        )

      ORDER BY p.cheque_due_date ASC
      `,
      [Number(lorry_id)]
    );

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("lorryChequesToCollect ERROR:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// =====================================================
// LORRY OPERATOR - OVERDUE PAYMENTS
// =====================================================

const lorryOverduePayments = async (req, res) => {
  try {
    const { lorry_id } = req.query;

    if (!lorry_id || !Number.isInteger(Number(lorry_id))) {
      return res.status(400).json({
        success: false,
        message: "Valid lorry_id is required",
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        p.payment_id,
        p.distribution_id,
        p.payment_status,
        p.payment_method,
        p.cheque_no,
        p.cheque_due_date,
        p.credit_due_date,
        p.remarks,
        i.invoice_number,
        i.grand_total,
        c.customer_name,
        d.distribution_date,

        CASE
          WHEN p.payment_method = 'CREDIT'
            THEN p.credit_due_date
          WHEN p.payment_method = 'CHEQUE'
            THEN p.cheque_due_date
        END AS due_date

      FROM payments p

      INNER JOIN distribution d
        ON p.distribution_id = d.distribution_id

      LEFT JOIN invoice i
        ON d.distribution_id = i.distribution_id
        AND i.is_active = 1

      LEFT JOIN customer c
        ON d.customer_id = c.customer_id

      WHERE p.is_active = 1
        AND d.is_active = 1
        AND p.payment_status = 'PENDING'

        AND (
          (p.payment_method = 'CREDIT'
            AND p.credit_due_date < CURDATE())
          OR
          (p.payment_method = 'CHEQUE'
            AND p.cheque_due_date < CURDATE())
        )

        AND EXISTS (
          SELECT 1
          FROM distribution_items di
          WHERE di.distribution_id = d.distribution_id
            AND di.lorry_id = ?
            AND di.is_active = 1
        )

      ORDER BY due_date ASC
      `,
      [Number(lorry_id)]
    );

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("lorryOverduePayments ERROR:", error);
    res.status(500).json({
      success: false,
      message: error.message,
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
  financialSummary,
  salesBySource,
  creditToCollect,
  chequesToCollect,
  overduePayments,
  lorryCreditToCollect,
  lorryChequesToCollect,
  lorryOverduePayments,
};
