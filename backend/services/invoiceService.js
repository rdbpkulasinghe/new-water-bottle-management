const db = require("../config/db");

// =========================
// CREATE INVOICE (AUTO)
// =========================

const createInvoice = async (distribution_id, connection) => {
  // GET DISTRIBUTION DETAILS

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

  // GET ACTIVE DISTRIBUTION ITEMS

  const [items] = await connection.query(
    `
    SELECT

    id,

    product_id,

    batch_number,

    quantity,

    unit_price


    FROM distribution_items


    WHERE distribution_id = ?

    AND is_active = 1


    `,

    [distribution_id],
  );

  if (items.length === 0) {
    throw new Error("No active items found");
  }

  // CALCULATE TOTAL

  let subtotal = 0;

  items.forEach((item) => {
    subtotal += Number(item.quantity) * Number(item.unit_price);
  });

  const grand_total = subtotal;

  // GENERATE INVOICE NUMBER

  const invoice_number = "INV-" + String(distribution_id).padStart(6, "0");

  // INSERT INVOICE

  const [invoiceResult] = await connection.query(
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


    VALUES(?,?,?,?,?,1)

    `,

    [distribution_id, invoice_number, book_invoice_no, subtotal, grand_total],
  );

  const invoice_id = invoiceResult.insertId;

  // INSERT INVOICE ITEMS

  for (const item of items) {
    await connection.query(
      `
      INSERT INTO invoice_items

      (

      invoice_id,

      product_id,

      batch_number,

      quantity,

      unit_price,

      total,

      is_active


      )


      VALUES(?,?,?,?,?,?,1)


      `,

      [
        invoice_id,

        item.product_id,

        item.batch_number,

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

const updateInvoice = async (distribution_id, connection) => {
  const [invoices] = await connection.query(
    `
    SELECT invoice_id
    FROM invoice
    WHERE distribution_id = ?
      AND is_active = 1
    FOR UPDATE
    `,
    [distribution_id],
  );

  if (invoices.length === 0) {
    throw new Error("Invoice not found for this distribution");
  }

  const invoiceId = invoices[0].invoice_id;

  const [distribution] = await connection.query(
    `
    SELECT book_invoice_no
    FROM distribution
    WHERE distribution_id = ?
    `,
    [distribution_id],
  );

  const [items] = await connection.query(
    `
    SELECT
      product_id,
      batch_number,
      SUM(quantity) AS quantity,
      MAX(unit_price) AS unit_price
    FROM distribution_items
    WHERE distribution_id = ?
      AND is_active = 1
    GROUP BY product_id
    `,
    [distribution_id],
  );

  if (items.length === 0) {
    throw new Error("No active items found");
  }

  let subtotal = 0;

  for (const item of items) {
    subtotal += Number(item.quantity) * Number(item.unit_price);
  }

  await connection.query(
    `
    UPDATE invoice
    SET
      book_invoice_no = ?,
      subtotal = ?,
      grand_total = ?
    WHERE invoice_id = ?
    `,
    [distribution[0].book_invoice_no, subtotal, subtotal, invoiceId],
  );

  await connection.query(
    `
    UPDATE invoice_items
    SET is_active = 0
    WHERE invoice_id = ?
    `,
    [invoiceId],
  );

  for (const item of items) {
    const total = Number(item.quantity) * Number(item.unit_price);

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
      [invoiceId, item.product_id, item.quantity, item.unit_price, total],
    );
  }

  return {
    invoice_id: invoiceId,
    subtotal,
    grand_total: subtotal,
  };
};

module.exports = {
  createInvoice,
  updateInvoice,
};
