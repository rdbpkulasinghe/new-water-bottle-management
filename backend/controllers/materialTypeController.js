const db = require("../config/db");

// GET ALL MATERIAL TYPES
const getMaterialTypes = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT *
      FROM material_type
      WHERE is_active = 1
      ORDER BY material_type_name
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch material types",
    });
  }
};

module.exports = {
  getMaterialTypes,
};
