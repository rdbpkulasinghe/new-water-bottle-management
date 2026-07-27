const db = require("../config/db");
const { createInvoice } = require("../services/invoiceService");
const ExcelJS = require("exceljs");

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

      INNER JOIN customer c
      ON d.customer_id = c.customer_id

      LEFT JOIN invoice i
      ON d.distribution_id = i.distribution_id
      AND i.is_active = 1

      WHERE d.is_active = 1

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

      INNER JOIN products p
      ON di.product_id = p.product_id

      WHERE di.is_active = 1
    `);

    const result = headers.map((h) => {
      const relatedItems = items.filter(
        (item) => item.distribution_id === h.distribution_id,
      );

      const total = relatedItems.reduce(
        (sum, item) => sum + Number(item.quantity) * Number(item.unit_price),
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
    console.log(err);

    res.status(500).json({
      message: err.message,
    });
  }
};

// =========================
// CREATE DISTRIBUTION
// + STOCK REDUCE
// + INVOICE
// + PAYMENT
// =========================

const createDistribution = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      customer_id,

      distribution_date,

      book_invoice_no,

      remarks,

      items,
    } = req.body;

    // CREATE HEADER

    const [result] = await connection.query(
      `
INSERT INTO distribution

(
customer_id,
distribution_date,
book_invoice_no,
remarks,
is_active
)

VALUES(?,?,?,?,1)

`,

      [customer_id, distribution_date, book_invoice_no, remarks],
    );

    const distribution_id = result.insertId;

    // INSERT ITEMS + REDUCE STOCK

    for (const item of items) {
      // CHECK STOCK

      const [stock] = await connection.query(
        `
SELECT

current_balance

FROM finished_goods_stock

WHERE product_id = ?

FOR UPDATE

`,

        [item.product_id],
      );

      if (stock.length === 0) {
        throw new Error(`Stock not found for product ${item.product_id}`);
      }

      const available = Number(stock[0].current_balance);

      if (available < Number(item.quantity)) {
        throw new Error(
          `Insufficient stock.
Available ${available},
Requested ${item.quantity}`,
        );
      }

      // INSERT DISTRIBUTION ITEM

      await connection.query(
        `
INSERT INTO distribution_items

(
distribution_id,
product_id,
quantity,
unit_price,
is_active
)

VALUES(?,?,?,?,1)

`,

        [distribution_id, item.product_id, item.quantity, item.unit_price],
      );

      // REDUCE STOCK

      await connection.query(
        `
UPDATE finished_goods_stock

SET current_balance =
current_balance - ?

WHERE product_id = ?

`,

        [item.quantity, item.product_id],
      );
    }

    // CREATE INVOICE

    const invoice = await createInvoice(distribution_id, connection);

    // CREATE PAYMENT

    await connection.query(
      `
INSERT INTO payments

(
distribution_id,
payment_status,
payment_method,
is_active
)

VALUES(?,?,?,1)

`,

      [distribution_id, "PENDING", "CASH"],
    );

    await connection.commit();

    res.json({
      success: true,

      message: "Distribution created successfully",

      distribution_id,

      invoice,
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

// =========================
// EXPORT MONTHLY
// =========================

const exportMonthlyDistribution = async (req, res) => {
  try {
    const { month } = req.query;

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


(di.quantity * di.unit_price)
AS total_price,


i.invoice_number



FROM distribution d


LEFT JOIN customer c

ON d.customer_id=c.customer_id



LEFT JOIN distribution_items di

ON d.distribution_id=di.distribution_id

AND di.is_active=1



LEFT JOIN products p

ON di.product_id=p.product_id



LEFT JOIN invoice i

ON d.distribution_id=i.distribution_id

AND i.is_active=1



WHERE d.is_active=1

AND DATE_FORMAT(
d.distribution_date,
'%Y-%m'
)=?


ORDER BY d.distribution_id DESC


`,

      [month],
    );

    const workbook = new ExcelJS.Workbook();

    const sheet = workbook.addWorksheet("Distribution Report");

    sheet.columns = [
      {
        header: "ID",
        key: "distribution_id",
        width: 10,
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
        header: "Price",
        key: "unit_price",
        width: 15,
      },

      {
        header: "Total",
        key: "total_price",
        width: 15,
      },

      {
        header: "Invoice",
        key: "invoice_number",
        width: 20,
      },
      {
        header: "Book Invoice No",
        key: "book_invoice_no",
        width: 20,
      },
    ];

    rows.forEach((row) => {
      sheet.addRow(row);
    });

    sheet.getRow(1).font = {
      bold: true,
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
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

// =========================
// DELETE DISTRIBUTION
// RESTORE STOCK
// =========================

const deleteDistribution = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { id } = req.params;

    await connection.beginTransaction();

    // GET ITEMS

    const [items] = await connection.query(
      `
SELECT

product_id,

quantity

FROM distribution_items

WHERE distribution_id=?

AND is_active=1

`,

      [id],
    );

    // RESTORE STOCK

    for (const item of items) {
      await connection.query(
        `
UPDATE finished_goods_stock

SET current_balance =
current_balance + ?

WHERE product_id=?

`,

        [item.quantity, item.product_id],
      );
    }

    // DISABLE ITEMS

    await connection.query(
      `
UPDATE distribution_items

SET is_active=0

WHERE distribution_id=?

`,

      [id],
    );

    // DISABLE INVOICE ITEMS

    await connection.query(
      `
UPDATE invoice_items

SET is_active=0

WHERE invoice_id IN

(
SELECT invoice_id
FROM invoice
WHERE distribution_id=?
)

`,

      [id],
    );

    // DISABLE INVOICE

    await connection.query(
      `
UPDATE invoice

SET is_active=0

WHERE distribution_id=?

`,

      [id],
    );

    // DISABLE PAYMENT

    await connection.query(
      `
UPDATE payments

SET is_active=0

WHERE distribution_id=?

`,

      [id],
    );

    // DISABLE DISTRIBUTION

    await connection.query(
      `
UPDATE distribution

SET is_active=0

WHERE distribution_id=?

`,

      [id],
    );

    await connection.commit();

    res.json({
      success: true,

      message: "Distribution deleted and stock restored",
    });
  } catch (err) {
    await connection.rollback();

    console.log(err);

    res.status(500).json({
      success: false,

      message: err.message,
    });
  } finally {
    connection.release();
  }
};

// =========================
// UPDATE DISTRIBUTION
// REVERSE OLD STOCK
// APPLY NEW STOCK
// =========================

const updateDistribution = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const { customer_id, distribution_date, book_invoice_no, remarks, items } =
      req.body;

    // =========================
    // GET OLD ITEMS
    // =========================

    const [oldItems] = await connection.query(
      `
      SELECT

      product_id,
      quantity

      FROM distribution_items

      WHERE distribution_id=?

      AND is_active=1

      `,
      [id],
    );

    // =========================
    // RESTORE OLD STOCK
    // =========================

    for (const item of oldItems) {
      await connection.query(
        `
        UPDATE finished_goods_stock

        SET current_balance =
        current_balance + ?

        WHERE product_id=?

        `,
        [item.quantity, item.product_id],
      );
    }

    // =========================
    // REMOVE OLD ITEMS
    // =========================

    await connection.query(
      `
      UPDATE distribution_items

      SET is_active=0

      WHERE distribution_id=?

      `,
      [id],
    );

    // =========================
    // UPDATE HEADER
    // =========================

    await connection.query(
      `
      UPDATE distribution

      SET

      customer_id=?,

      distribution_date=?,

      book_invoice_no=?,

      remarks=?

      WHERE distribution_id=?

      `,
      [customer_id, distribution_date, book_invoice_no, remarks, id],
    );

    // =========================
    // INSERT NEW ITEMS
    // REDUCE STOCK
    // =========================

    for (const item of items) {
      // CHECK STOCK

      const [stock] = await connection.query(
        `
        SELECT current_balance

        FROM finished_goods_stock

        WHERE product_id=?

        FOR UPDATE

        `,
        [item.product_id],
      );

      if (stock.length === 0) {
        throw new Error(`Stock not found ${item.product_id}`);
      }

      const available = Number(stock[0].current_balance);

      if (available < Number(item.quantity)) {
        throw new Error(
          `
          Insufficient stock.
          Available ${available}
          Requested ${item.quantity}
          `,
        );
      }

      // INSERT NEW ITEM

      await connection.query(
        `
        INSERT INTO distribution_items

        (
          distribution_id,
          product_id,
          quantity,
          unit_price,
          is_active
        )

        VALUES(?,?,?,?,1)

        `,
        [id, item.product_id, item.quantity, item.unit_price],
      );

      // REDUCE NEW STOCK

      await connection.query(
        `
        UPDATE finished_goods_stock

        SET current_balance =
        current_balance - ?

        WHERE product_id=?

        `,
        [item.quantity, item.product_id],
      );
    }

    await connection.commit();

    res.json({
      success: true,

      message: "Distribution updated successfully",
    });
  } catch (err) {
    await connection.rollback();

    console.log(err);

    res.status(500).json({
      success: false,

      message: err.message,
    });
  } finally {
    connection.release();
  }
};

module.exports = {
  getDistributions,

  createDistribution,

  deleteDistribution,

  exportMonthlyDistribution,
  updateDistribution,
};
