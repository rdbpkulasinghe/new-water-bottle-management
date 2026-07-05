const db = require("../config/db");

const getMaterialNames = async (req, res) => {
  try {
    const { type_id, size_id } = req.query;

    const [rows] = await db.query(
      `SELECT *
       FROM material_names
       WHERE is_active = 1
       AND material_type_id = ?
       AND material_size_id = ?
       ORDER BY material_name`,
      [type_id, size_id]
    );

    res.json(rows);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error" });
  }
};
module.exports = {
  getMaterialNames,
};