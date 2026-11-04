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

      quantity,

      unit_price,

      total,

      is_active


      )


      VALUES(?,?,?,?,?,1)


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
