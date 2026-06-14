const db = require("../config/db");

// GET SIZES BY TYPE
const getSizesByType = async (req, res) => {
  try {
    const { typeId } = req.params;

    const [rows] = await db.query(
      `
      SELECT *
      FROM material_size
      WHERE material_type_id = ?
      AND is_active = 1
      ORDER BY size_name
      `,
      [typeId],
    );

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch material sizes",
    });
  }
};

module.exports = {
  getSizesByType,
};
