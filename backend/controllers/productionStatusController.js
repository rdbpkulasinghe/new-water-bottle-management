const db = require("../config/db");

// START
const startProduction = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query(
      "SELECT * FROM production_in WHERE prod_in_id = ?",
      [id],
    );

    if (!rows.length) return res.status(404).json({ message: "Not found" });

    if (rows[0].status !== "PENDING")
      return res.status(400).json({ message: "Only PENDING allowed" });

    await db.query(
      `UPDATE production_in
       SET status='IN_PROGRESS',
           started_at = NOW()
       WHERE prod_in_id=?`,
      [id],
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// COMPLETE
const completeProduction = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query(
      "SELECT * FROM production_in WHERE prod_in_id = ?",
      [id],
    );

    if (!rows.length) return res.status(404).json({ message: "Not found" });

    if (rows[0].status !== "IN_PROGRESS")
      return res.status(400).json({ message: "Must be IN_PROGRESS" });

    await db.query(
      `UPDATE production_in
       SET status='COMPLETED',
           completed_at = NOW(),
           duration_minutes = TIMESTAMPDIFF(MINUTE, started_at, NOW())
       WHERE prod_in_id=?`,
      [id],
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// CANCEL
const cancelProduction = async (req, res) => {
  const { id } = req.params;

  try {
    await db.query(
      `UPDATE production_in
       SET status='CANCELLED',
           cancelled_at = NOW()
       WHERE prod_in_id=?`,
      [id],
    );

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  startProduction,
  completeProduction,
  cancelProduction,
};
