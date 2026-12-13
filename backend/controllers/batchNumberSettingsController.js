
const db = require("../config/db");

// GET batch number settings
const getBatchNumberSettings = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM batch_number_settings ORDER BY id ASC LIMIT 1"
    );

    if (rows.length === 0) {
      return res.json({
        batch_mode: "DATE",
      });
    }

    return res.json(rows[0]);
  } catch (error) {
    console.error("Get batch settings error:", error);

    return res.status(500).json({
      message: "Failed to get batch number settings",
    });
  }
};

// UPDATE batch number settings
const updateBatchNumberSettings = async (req, res) => {
  try {
    const { batch_mode } = req.body;

    if (!["DATE", "MANUAL"].includes(batch_mode)) {
      return res.status(400).json({
        message: "Invalid batch number mode",
      });
    }

    const [rows] = await db.query(
      "SELECT id FROM batch_number_settings ORDER BY id ASC LIMIT 1"
    );

    if (rows.length === 0) {
      await db.query(
        "INSERT INTO batch_number_settings (batch_mode) VALUES (?)",
        [batch_mode]
      );
    } else {
      await db.query(
        "UPDATE batch_number_settings SET batch_mode = ? WHERE id = ?",
        [batch_mode, rows[0].id]
      );
    }

    return res.json({
      message: "Batch number setting saved successfully",
      batch_mode,
    });
  } catch (error) {
    console.error("Save batch settings error:", error);

    return res.status(500).json({
      message: "Failed to save batch number settings",
    });
  }
};

// EXPORT FUNCTIONS
module.exports = {
  getBatchNumberSettings,
  updateBatchNumberSettings,
};
