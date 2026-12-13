const db = require("../config/db");

// GET DISTRIBUTION SETTINGS
const getDistributionSettings = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT batch_selection_mode
      FROM distribution_settings
      WHERE id = 1
    `);

    res.json({
      batch_selection_mode:
        rows[0]?.batch_selection_mode || "FIFO",
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: err.message });
  }
};

// UPDATE DISTRIBUTION SETTINGS
const updateDistributionSettings = async (req, res) => {
  try {
    const { batch_selection_mode } = req.body;

    if (!["MANUAL", "FIFO"].includes(batch_selection_mode)) {
      return res.status(400).json({
        message: "Invalid batch selection mode",
      });
    }

    await db.query(
      `UPDATE distribution_settings
       SET batch_selection_mode = ?
       WHERE id = 1`,
      [batch_selection_mode]
    );

    res.json({
      success: true,
      batch_selection_mode,
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: err.message });
  }
};

module.exports = {
  getDistributionSettings,
  updateDistributionSettings,
};