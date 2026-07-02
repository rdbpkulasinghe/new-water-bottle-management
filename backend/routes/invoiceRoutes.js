const express = require("express");
const router = express.Router();
const db = require("../config/db");

// ======================
// GET ALL INVOICES
// ======================
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        i.invoice_id,
        i.invoice_number,
        i.subtotal,
        i.grand_total,
        i.created_at,
        d.distribution_id,
        c.customer_name
      FROM invoice i
      JOIN distribution d ON i.distribution_id = d.distribution_id
      JOIN customer c ON d.customer_id = c.customer_id
      ORDER BY i.invoice_id DESC
    `);

    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ======================
// GET SINGLE INVOICE
// ======================
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [invoice] = await db.query(
      `SELECT * FROM invoice WHERE invoice_id = ?`,
      [id],
    );

    const [items] = await db.query(
      `
      SELECT 
        ii.*,
        p.product_name,
        p.size
      FROM invoice_items ii
      JOIN products p ON ii.product_id = p.product_id
      WHERE ii.invoice_id = ?
      `,
      [id],
    );

    res.json({
      invoice: invoice[0],
      items,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/by-distribution/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [invoice] = await db.query(
      `SELECT * FROM invoice WHERE distribution_id = ?`,
      [id],
    );

    if (invoice.length === 0) {
      return res.status(404).json({
        message: "Invoice not found",
      });
    }

    const invoice_id = invoice[0].invoice_id;

    const [items] = await db.query(
      `
      SELECT 
        ii.*,
        p.product_name,
        p.size
      FROM invoice_items ii
      JOIN products p ON ii.product_id = p.product_id
      WHERE ii.invoice_id = ?
      `,
      [invoice_id],
    );

    res.json({
      invoice: invoice[0],
      items,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
