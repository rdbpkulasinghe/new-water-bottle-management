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
const createDistribution = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { customer_id, distribution_date, remarks, items } = req.body;

    // 1. insert distribution
    const [result] = await connection.query(
      `INSERT INTO distribution
       (customer_id, distribution_date, remarks)
       VALUES (?, ?, ?)`,
      [customer_id, distribution_date, remarks],
    );

    const distribution_id = result.insertId;

    // 2. items + stock
    for (let item of items) {
      await connection.query(
        `INSERT INTO distribution_items
         (distribution_id, product_id, quantity, unit_price)
         VALUES (?, ?, ?, ?)`,
        [distribution_id, item.product_id, item.quantity, item.unit_price],
      );

      await connection.query(
        `UPDATE finished_goods_stock
         SET current_balance = current_balance - ?
         WHERE product_id = ?`,
        [item.quantity, item.product_id],
      );
    }

    // 3. create invoice
    const invoice = await createInvoice(distribution_id, connection);

    await connection.commit();

    res.json({
      success: true,
      distribution_id,
      ...invoice,
    });
  } catch (err) {
    await connection.rollback();
    res.status(500).json({ message: err.message });
  } finally {
    connection.release();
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
};
