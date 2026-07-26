const db = require("../config/db");
const { createInvoice } = require("../services/invoiceService");

// =========================
// GET ALL DISTRIBUTIONS
// =========================
const getDistributions = async (req, res) => {
  try {
    const [headers] = await db.query(`
  SELECT 
    d.distribution_id,
    d.customer_id,
    c.customer_name,
    d.distribution_date,
    d.book_invoice_no,
    d.remarks,
    i.invoice_number,
    i.invoice_id,
    i.grand_total
  FROM distribution d
  JOIN customer c ON d.customer_id = c.customer_id
  LEFT JOIN invoice i 
    ON i.distribution_id = d.distribution_id
  ORDER BY d.distribution_id DESC
`);

    const [items] = await db.query(`
      SELECT 
        di.distribution_id,
        di.product_id,
        p.product_name,
        p.size,
        di.quantity,
        di.unit_price
      FROM distribution_items di
      JOIN products p ON di.product_id = p.product_id
    `);

    const result = headers.map((h) => {
      const relatedItems = items.filter(
        (i) => i.distribution_id === h.distribution_id,
      );

      const total = relatedItems.reduce(
        (sum, i) => sum + i.quantity * i.unit_price,
        0,
      );

      return {
        ...h,
        items: relatedItems,
        total,
      };
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// =========================
// CREATE DISTRIBUTION + INVOICE
// =========================
// =========================
// CREATE DISTRIBUTION + INVOICE + PAYMENT
// =========================

const createDistribution = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { customer_id, distribution_date, book_invoice_no, remarks, items } =
      req.body;

    // 1. INSERT DISTRIBUTION
    const [result] = await connection.query(
      `
      INSERT INTO distribution
      (
        customer_id,
        distribution_date,
        book_invoice_no,
        remarks
      )
      VALUES (?, ?, ?, ?)
      `,
      [customer_id, distribution_date, book_invoice_no, remarks],
    );

    const distribution_id = result.insertId;

    // 2. INSERT ITEMS + UPDATE FINISHED STOCK

    for (let item of items) {
      await connection.query(
        `
        INSERT INTO distribution_items
        (
          distribution_id,
          product_id,
          quantity,
          unit_price
        )

        VALUES (?, ?, ?, ?)

        `,
        [distribution_id, item.product_id, item.quantity, item.unit_price],
      );

      await connection.query(
        `
        UPDATE finished_goods_stock

        SET current_balance = current_balance - ?

        WHERE product_id = ?

        `,
        [item.quantity, item.product_id],
      );
    }

    // 3. CALCULATE TOTAL AMOUNT

    const [totalResult] = await connection.query(
      `
      SELECT 
      SUM(quantity * unit_price) AS total_amount

      FROM distribution_items

      WHERE distribution_id = ?

      `,
      [distribution_id],
    );

    const totalAmount = totalResult[0].total_amount || 0;

    // 4. CREATE INVOICE

    const invoice = await createInvoice(distribution_id, connection);

    // 5. CREATE PAYMENT AUTO

    // 5. CREATE PAYMENT AUTO

    await connection.query(
      `
  INSERT INTO payments
  (
    distribution_id,
    payment_status,
    payment_method
  )

  VALUES (?, ?, ?)

  `,
      [distribution_id, "PENDING", "CASH"],
    );

    await connection.commit();

    res.json({
      success: true,

      message: "Distribution created successfully",

      distribution_id,

      invoice,

      payment: {
        status: "PENDING",
        amount: totalAmount,
      },
    });
  } catch (err) {
    await connection.rollback();

    console.log("Create Distribution Error:", err);

    res.status(500).json({
      success: false,

      message: err.message,
    });
  } finally {
    connection.release();
  }
};

//export

const ExcelJS = require("exceljs");

// =========================
// EXPORT MONTHLY DISTRIBUTION
// =========================

const exportMonthlyDistribution = async (req, res) => {
  try {
    const { month } = req.query;

    if (!month) {
      return res.status(400).json({
        success: false,
        message: "Month is required",
      });
    }

    const [rows] = await db.query(
      `

      SELECT

        d.distribution_id,
        d.distribution_date,
        d.book_invoice_no,
        d.remarks,

        c.customer_name,

        p.product_name,
        p.size,

        di.quantity,
        di.unit_price,

        (di.quantity * di.unit_price) AS total_price,

        i.invoice_number


      FROM distribution d


      LEFT JOIN customer c
        ON d.customer_id = c.customer_id


      LEFT JOIN distribution_items di
        ON d.distribution_id = di.distribution_id


      LEFT JOIN products p
        ON di.product_id = p.product_id


      LEFT JOIN invoice i
        ON i.distribution_id = d.distribution_id


      WHERE DATE_FORMAT(
        d.distribution_date,
        '%Y-%m'
      ) = ?


      ORDER BY d.distribution_id DESC


    `,
      [month],
    );

    const workbook = new ExcelJS.Workbook();

    const worksheet = workbook.addWorksheet("Distribution Report");

    worksheet.columns = [
      {
        header: "Distribution ID",
        key: "distribution_id",
        width: 15,
      },

      {
        header: "Date",
        key: "distribution_date",
        width: 15,
      },

      {
        header: "Customer",
        key: "customer_name",
        width: 25,
      },

      {
        header: "Product",
        key: "product_name",
        width: 25,
      },

      {
        header: "Size",
        key: "size",
        width: 15,
      },

      {
        header: "Quantity",
        key: "quantity",
        width: 15,
      },

      {
        header: "Unit Price",
        key: "unit_price",
        width: 15,
      },

      {
        header: "Total",
        key: "total_price",
        width: 15,
      },

      {
        header: "Invoice No",
        key: "invoice_number",
        width: 20,
      },
      {
        header: "Book Invoice No",
        key: "book_invoice_no",
        width: 20,
      },

      {
        header: "Remarks",
        key: "remarks",
        width: 25,
      },
    ];

    rows.forEach((row) => {
      worksheet.addRow({
        distribution_id: row.distribution_id,

        distribution_date: row.distribution_date
          ? new Date(row.distribution_date).toISOString().split("T")[0]
          : "",

        customer_name: row.customer_name || "-",

        product_name: row.product_name || "-",

        size: row.size || "-",

        quantity: row.quantity,

        unit_price: row.unit_price,

        total_price: row.total_price,

        invoice_number: row.invoice_number || "-",

        book_invoice_no: row.book_invoice_no || "-",

        remarks: row.remarks || "-",
      });
    });

    worksheet.getRow(1).font = {
      bold: true,
    };

    worksheet.autoFilter = {
      from: "A1",
      to: "K1",
    };

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=Distribution_${month}.xlsx`,
    );

    await workbook.xlsx.write(res);

    res.end();
  } catch (error) {
    console.log("Distribution Export Error:", error);

    res.status(500).json({
      success: false,
      message: "Export failed",
      error: error.message,
    });
  }
};

// =========================
// DELETE
// =========================
const deleteDistribution = async (req, res) => {
  try {
    const { id } = req.params;

    await db.query(`DELETE FROM distribution WHERE distribution_id=?`, [id]);

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getDistributions,
  createDistribution,
  deleteDistribution,
  exportMonthlyDistribution,
};
