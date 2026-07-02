const createInvoice = async (distribution_id, connection) => {
  // 1. calculate total
  const [items] = await connection.query(
    `SELECT * FROM distribution_items WHERE distribution_id=?`,
    [distribution_id],
  );

  const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);

  const grand_total = subtotal;

  // 2. invoice number (simple version)
  const invoice_number = "INV-" + String(distribution_id).padStart(6, "0");

  // 3. insert invoice
  const [result] = await connection.query(
    `INSERT INTO invoice
     (distribution_id, invoice_number, subtotal, grand_total)
     VALUES (?, ?, ?, ?)`,
    [distribution_id, invoice_number, subtotal, grand_total],
  );

  const invoice_id = result.insertId;

  // 4. insert invoice items
  for (let i of items) {
    await connection.query(
      `INSERT INTO invoice_items
       (invoice_id, product_id, quantity, unit_price, total)
       VALUES (?, ?, ?, ?, ?)`,
      [
        invoice_id,
        i.product_id,
        i.quantity,
        i.unit_price,
        i.quantity * i.unit_price,
      ],
    );
  }

  return { invoice_id, invoice_number };
};

module.exports = { createInvoice };
