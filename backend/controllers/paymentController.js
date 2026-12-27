const db = require("../config/db");
const ExcelJS = require("exceljs");

// =========================
// GET ALL PAYMENTS
// =========================

const getPayments = async (req, res) => {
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
    p.credit_due_date,
    p.paid_date,

    p.remarks,


    d.book_invoice_no,
    d.distribution_date,


    i.invoice_number,
    i.grand_total AS amount,


    c.customer_name


    FROM payments p


    INNER JOIN distribution d

    ON p.distribution_id = d.distribution_id

    AND d.is_active = 1



    LEFT JOIN invoice i

    ON d.distribution_id = i.distribution_id

    AND i.is_active = 1



    LEFT JOIN customer c

    ON d.customer_id = c.customer_id



    WHERE p.is_active = 1



    ORDER BY p.payment_id DESC


    `);

    res.json(rows);
  } catch (err) {
    console.log("Get Payment Error:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};

// =========================
// CREATE PAYMENT
// =========================
// Normally not needed because
// distribution create auto creates payment
// Keep only if manual payment required
// =========================

const createPayment = async (req, res) => {
  try {
    const {
      distribution_id,

      payment_status,

      payment_method,

      cheque_no,

      cheque_date,

      cheque_due_date,

      credit_due_date,

      remarks,
    } = req.body;

    if (payment_method === "CHEQUE" && !cheque_no) {
      return res.status(400).json({
        message: "Cheque number required",
      });
    }

    const [exist] = await db.query(
      `

SELECT payment_id

FROM payments

WHERE distribution_id=?

AND is_active=1

`,

      [distribution_id],
    );

    if (exist.length > 0) {
      return res.status(400).json({
        message: "Payment already exists",
      });
    }

    await db.query(
      `

      INSERT INTO payments


      (

      distribution_id,

      payment_status,

      payment_method,

      cheque_no,

      cheque_date,

      cheque_due_date,

      credit_due_date,

      remarks,

      is_active


      )


      VALUES(?,?,?,?,?,?,?,?,1)


      `,

      [
        distribution_id,

        payment_status,

        payment_method,

        cheque_no || null,

        cheque_date || null,

        cheque_due_date || null,

        credit_due_date || null,

        remarks || null,
      ],
    );

    res.json({
      success: true,

      message: "Payment Added",
    });
  } catch (err) {
    console.log(err);

    res.status(500).json({
      message: err.message,
    });
  }
};

// =========================
// UPDATE PAYMENT
// =========================

const updatePayment = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      payment_status,

      payment_method,

      cheque_no,

      cheque_date,

      cheque_due_date,

      credit_due_date,

      remarks,
    } = req.body;

    await db.query(
      `

UPDATE payments


SET


payment_status=?,

payment_method=?,

cheque_no=?,

cheque_date=?,

cheque_due_date=?,

credit_due_date=?,


remarks=?,



paid_date = CASE
  WHEN ? = 'PAID' AND payment_status != 'PAID'
    THEN CURDATE()
  WHEN ? = 'PAID'
    THEN COALESCE(paid_date, CURDATE())
  ELSE NULL
END



WHERE payment_id=?

AND is_active=1


`,

      [
        payment_status,

        payment_method,

        cheque_no || null,

        cheque_date || null,

        cheque_due_date || null,

        credit_due_date || null,

        remarks || null,

        payment_status,

        payment_status,

        id,
      ],
    );

    res.json({
      success: true,

      message: "Payment Updated",
    });
  } catch (err) {
    console.log(err);

    res.status(500).json({
      message: err.message,
    });
  }
};

// =========================
// SOFT DELETE PAYMENT
// =========================

const deletePayment = async (req, res) => {
  try {
    const { id } = req.params;

    await db.query(
      `

UPDATE payments

SET is_active=0

WHERE payment_id=?


`,

      [id],
    );

    res.json({
      success: true,

      message: "Payment deleted",
    });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

// =========================
// EXPORT MONTHLY PAYMENTS
// =========================

const exportMonthlyPayments = async (req, res) => {
  try {
    const { month } = req.query;

    if (!month) {
      return res.status(400).json({
        message: "Month is required. Example: 2026-09",
      });
    }

    const [rows] = await db.query(
      `
      SELECT

        p.payment_id,
        p.distribution_id,

        d.distribution_date,
        d.book_invoice_no,

        c.customer_name,

        i.invoice_number,
        i.grand_total AS amount,

        p.payment_status,
        p.payment_method,

        p.cheque_no,
        p.cheque_date,
        p.cheque_due_date,
        p.credit_due_date,
        p.paid_date,

        p.remarks

      FROM payments p

      INNER JOIN distribution d
        ON p.distribution_id = d.distribution_id
        AND d.is_active = 1

      LEFT JOIN invoice i
        ON d.distribution_id = i.distribution_id
        AND i.is_active = 1

      LEFT JOIN customer c
        ON d.customer_id = c.customer_id

      WHERE p.is_active = 1

      AND DATE_FORMAT(
        d.distribution_date,
        '%Y-%m'
      ) = ?

      ORDER BY p.payment_id DESC
      `,
      [month],
    );

    // =========================
    // CREATE WORKBOOK
    // =========================

    const workbook = new ExcelJS.Workbook();

    const sheet = workbook.addWorksheet("Payment Report");

    // =========================
    // COLUMNS
    // =========================

    sheet.columns = [
      {
        header: "Payment ID",
        key: "payment_id",
        width: 12,
      },

      {
        header: "Distribution ID",
        key: "distribution_id",
        width: 16,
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
        header: "Amount",
        key: "amount",
        width: 15,
      },

      {
        header: "Payment Status",
        key: "payment_status",
        width: 18,
      },

      {
        header: "Payment Method",
        key: "payment_method",
        width: 18,
      },

      {
        header: "Cheque No",
        key: "cheque_no",
        width: 18,
      },

      {
        header: "Cheque Date",
        key: "cheque_date",
        width: 15,
      },

      {
        header: "Cheque Due Date",
        key: "cheque_due_date",
        width: 18,
      },
      {
        header: "Credit Due Date",
        key: "credit_due_date",
        width: 18,
      },

      {
        header: "Paid Date",
        key: "paid_date",
        width: 15,
      },

      {
        header: "Remarks",
        key: "remarks",
        width: 30,
      },
    ];

    // =========================
    // ADD DATA
    // =========================

    rows.forEach((row) => {
      sheet.addRow(row);
    });

    // =========================
    // HEADER STYLE
    // =========================

    sheet.getRow(1).font = {
      bold: true,
    };

    // =========================
    // DATE FORMAT
    // =========================

    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;

      const distributionDate = row.getCell("distribution_date");

      if (distributionDate.value) {
        distributionDate.numFmt = "yyyy-mm-dd";
      }

      const chequeDate = row.getCell("cheque_date");

      if (chequeDate.value) {
        chequeDate.numFmt = "yyyy-mm-dd";
      }

      const chequeDueDate = row.getCell("cheque_due_date");

      if (chequeDueDate.value) {
        chequeDueDate.numFmt = "yyyy-mm-dd";
      }

      const creditDueDate = row.getCell("credit_due_date");

      if (creditDueDate.value) {
        creditDueDate.numFmt = "yyyy-mm-dd";
      }

      const paidDate = row.getCell("paid_date");

      if (paidDate.value) {
        paidDate.numFmt = "yyyy-mm-dd";
      }

      const amount = row.getCell("amount");

      if (amount.value !== null && amount.value !== undefined) {
        amount.numFmt = "#,##0.00";
      }
    });

    // =========================
    // TOTAL
    // =========================

    if (rows.length > 0) {
      const totalRow = sheet.addRow({
        customer_name: "TOTAL",
        amount: rows.reduce((sum, row) => sum + Number(row.amount || 0), 0),
      });

      totalRow.font = {
        bold: true,
      };

      totalRow.getCell("amount").numFmt = "#,##0.00";
    }

    // =========================
    // RESPONSE
    // =========================

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=Payments_${month}.xlsx`,
    );

    await workbook.xlsx.write(res);

    res.end();
  } catch (err) {
    console.log("Export Payment Error:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};

module.exports = {
  getPayments,

  createPayment,

  updatePayment,

  deletePayment,

  exportMonthlyPayments,
};
