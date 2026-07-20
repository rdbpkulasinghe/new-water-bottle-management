const db = require("../config/db");

const getRawMaterialStock = async (req, res) => {
  try {
    const [rows] = await db.query(`
  SELECT
    rm.material_name_id,
    mn.material_name,
    mt.material_type_name,
    ms.size_name,
    MAX(rm.unit) AS unit,

    SUM(rms.total_in_qty) AS total_in_qty,
    SUM(rms.total_issue_qty) AS total_issue_qty,
    SUM(rms.current_balance) AS current_balance

FROM raw_material_stock rms

JOIN raw_material rm
    ON rms.material_id = rm.material_id

JOIN material_names mn
    ON rm.material_name_id = mn.material_name_id

JOIN material_type mt
    ON rm.material_type_id = mt.material_type_id

JOIN material_size ms
    ON rm.material_size_id = ms.material_size_id

WHERE rm.is_active = 1

GROUP BY
    rm.material_name_id,
    mn.material_name,
    mt.material_type_name,
    ms.size_name

ORDER BY
    mn.material_name;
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

//new aded

const getProductionMaterials = async (req, res) => {
  try {
    const [rows] = await db.query(`

      SELECT

        rm.material_name_id,

        mn.material_name,

        mt.material_type_name,

        ms.size_name,

        MAX(rm.unit) AS unit,

        SUM(rms.current_balance) AS current_balance


      FROM raw_material_stock rms


      JOIN raw_material rm
        ON rms.material_id = rm.material_id


      JOIN material_names mn
        ON rm.material_name_id = mn.material_name_id


      JOIN material_type mt
        ON rm.material_type_id = mt.material_type_id


      JOIN material_size ms
        ON rm.material_size_id = ms.material_size_id



      WHERE rm.is_active = 1

      AND rms.current_balance > 0



      GROUP BY

        rm.material_name_id,

        mn.material_name,

        mt.material_type_name,

        ms.size_name



      ORDER BY mn.material_name

    `);

    res.json(rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,

      message: "Failed to load production materials",
    });
  }
};

module.exports = {
  getRawMaterialStock,
  getProductionMaterials,
};