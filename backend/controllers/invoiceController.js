const db = require("../config/db");

// ============================
// CREATE INVOICE (AUTO)
// ============================

const createInvoice = async (distribution_id, connection) => {
  // 1. Get active distribution

  const [distribution] = await connection.query(
    `
    SELECT 
      book_invoice_no

    FROM distribution

    WHERE distribution_id = ?

    AND is_active = 1
    `,
    [distribution_id],
  );

  if (distribution.length === 0) {
    throw new Error("Distribution not found");
  }

  const book_invoice_no = distribution[0].book_invoice_no;

  // 2. Get active distribution items

  const [items] = await connection.query(
    `
    SELECT

      product_id,
      quantity,
      unit_price

    FROM distribution_items

    WHERE distribution_id = ?

    AND is_active = 1

    `,
    [distribution_id],
  );

  if (items.length === 0) {
    throw new Error("No active items found for invoice");
  }

  // 3. Calculate total

  let subtotal = 0;

  for (const item of items) {
    subtotal += Number(item.quantity) * Number(item.unit_price);
  }

  const grand_total = subtotal;

  // 4. Generate invoice number

  const invoice_number = "INV-" + String(distribution_id).padStart(6, "0");

  // 5. Insert invoice

  const [invoice] = await connection.query(
    `
    INSERT INTO invoice

    (
      distribution_id,
      invoice_number,
      book_invoice_no,
      subtotal,
      grand_total,
      is_active
    )

    VALUES (?, ?, ?, ?, ?, 1)

    `,
    [distribution_id, invoice_number, book_invoice_no, subtotal, grand_total],
  );

  const invoice_id = invoice.insertId;

  // 6. Insert invoice items

  for (const item of items) {
    await connection.query(
      `
      INSERT INTO invoice_items

      (
        invoice_id,
        product_id,
        quantity,
        unit_price,
        total,
        is_active
      )

      VALUES (?, ?, ?, ?, ?, 1)

      `,
      [
        invoice_id,
        item.product_id,
        item.quantity,
        item.unit_price,
        Number(item.quantity) * Number(item.unit_price),
      ],
    );
  }

  return {
    invoice_id,

    invoice_number,

    book_invoice_no,

    subtotal,

    grand_total,
  };
};

module.exports = {
  createInvoice,
};
