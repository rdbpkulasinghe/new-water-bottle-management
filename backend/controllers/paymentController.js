const db = require("../config/db");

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

remarks,

is_active


)


VALUES(?,?,?,?,?,?,1)


`,

      [
        distribution_id,

        payment_status,

        payment_method,

        cheque_no || null,

        cheque_date || null,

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


remarks=?,



paid_date =

CASE

WHEN ?='PAID'

THEN CURDATE()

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

        remarks || null,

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

module.exports = {
  getPayments,

  createPayment,

  updatePayment,

  deletePayment,
};
