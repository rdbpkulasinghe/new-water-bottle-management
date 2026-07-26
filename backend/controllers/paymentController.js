const db = require("../config/db");

// GET PAYMENTS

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


LEFT JOIN distribution d
ON p.distribution_id=d.distribution_id


LEFT JOIN invoice i
ON d.distribution_id=i.distribution_id


LEFT JOIN customer c
ON d.customer_id=c.customer_id


ORDER BY p.payment_id DESC


`);

    res.json(rows);
  } catch (err) {
    console.log(err);

    res.status(500).json({
      message: err.message,
    });
  }
};

// CREATE PAYMENT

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

    await db.query(
      `

INSERT INTO payments

(
distribution_id,
payment_status,
payment_method,
cheque_no,
cheque_date,
remarks

)

VALUES(?,?,?,?,?,?)

`,
      [
        distribution_id,
        payment_status,
        payment_method,
        cheque_no || null,
        cheque_date || null,
        remarks,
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

// UPDATE PAYMENT STATUS

const updatePayment = async (req, res) => {
  try {
    const { id } = req.params;

    const { payment_status, payment_method, cheque_no, cheque_date, remarks } =
      req.body;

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
WHEN ?='PAID' THEN CURDATE()
ELSE NULL
END


WHERE payment_id=?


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
};
