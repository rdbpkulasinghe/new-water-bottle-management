const db = require("../config/db");

const getRawMaterialStock = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        rms.stock_id,
        rms.material_id,
        rm.material_name,
        mt.material_type_name,
        ms.size_name,
        rm.unit,
        rms.total_in_qty,
        rms.total_issue_qty,
        rms.current_balance
      FROM raw_material_stock rms
      LEFT JOIN raw_material rm
        ON rms.material_id = rm.material_id
      LEFT JOIN material_type mt
        ON rm.material_type_id = mt.material_type_id
      LEFT JOIN material_size ms
        ON rm.material_size_id = ms.material_size_id
      WHERE rm.is_active = 1
      ORDER BY rm.material_name ASC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch stock",
      error: error.message,
    });
  }
};

module.exports = {
  getRawMaterialStock,
};
