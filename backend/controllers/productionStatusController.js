const db = require("../config/db");

const updateProductionStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT status FROM production_in WHERE prod_in_id = ?`,
      [id]
    );

    if (!rows.length) {
      await connection.rollback();
      return res.status(404).json({ message: "Not found" });
    }

    const current = rows[0].status;

    const STATUS_FLOW = {
      PENDING: ["IN_PROGRESS", "CANCELLED"],
      IN_PROGRESS: ["COMPLETED", "CANCELLED"],
      COMPLETED: [],
      CANCELLED: [],
    };

    const allowed = STATUS_FLOW[current]?.includes(status);

    if (!allowed) {
      await connection.rollback();
      return res.status(400).json({
        message: `Invalid transition: ${current} → ${status}`,
      });
    }

    // 1. UPDATE STATUS
    await connection.query(
      `UPDATE production_in SET status = ? WHERE prod_in_id = ?`,
      [status, id]
    );

    // 2. COMPLETED → CREATE production_out ONLY
    if (status === "COMPLETED") {
      await connection.query(
        `INSERT INTO production_out
         (prod_in_id, out_date, shift, remarks, created_at)
         SELECT prod_in_id, NOW(), shift_id, remarks, NOW()
         FROM production_in
         WHERE prod_in_id = ?`,
        [id]
      );
    }

    await connection.commit();

    res.json({
      success: true,
      message: "Status updated successfully",
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection.release();
  }
};

module.exports = {
  updateProductionStatus,
};