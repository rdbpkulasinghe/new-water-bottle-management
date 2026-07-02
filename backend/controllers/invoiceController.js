const db = require("../config/db");

// ============================
// CREATE INVOICE (AUTO)
// ============================
const createInvoice = async (distribution_id, connection) => {
  // 1. Get distribution items
  const [items] = await connection.query(
    `SELECT * FROM distribution_items WHERE distribution_id = ?`,
    [distribution_id],
  );

  if (items.length === 0) {
    throw new Error("No items found for invoice");
  }

  // 2. Calculate totals
  let subtotal = 0;

  for (let item of items) {
    subtotal += Number(item.quantity) * Number(item.unit_price);
  }

  const grand_total = subtotal;

  // 3. Generate invoice number
  const invoice_number = "INV-" + String(distribution_id).padStart(6, "0");

  // 4. Insert invoice
  const [invoice] = await connection.query(
    `INSERT INTO invoice
     (distribution_id, invoice_number, subtotal, grand_total)
     VALUES (?, ?, ?, ?)`,
    [distribution_id, invoice_number, subtotal, grand_total],
  );

  const invoice_id = invoice.insertId;

  // 5. Insert invoice items
  for (let item of items) {
    await connection.query(
      `INSERT INTO invoice_items
       (invoice_id, product_id, quantity, unit_price, total)
       VALUES (?, ?, ?, ?, ?)`,
      [
        invoice_id,
        item.product_id,
        item.quantity,
        item.unit_price,
        item.quantity * item.unit_price,
      ],
    );
  }

  return invoice_id;
};

module.exports = {
  createInvoice,
};
