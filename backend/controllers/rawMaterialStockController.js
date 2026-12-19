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
    SUM(rms.current_balance) AS current_balance,

    rms.customer_id,

    c.customer_name AS customer_name,

    CASE
        WHEN rms.customer_id IS NULL THEN 'Company'
        ELSE c.customer_name
    END AS owner_name,

    CASE
        WHEN rms.customer_id IS NULL THEN 'company'
        ELSE 'customer'
    END AS owner_type


FROM raw_material_stock rms

JOIN raw_material rm
ON rms.material_id = rm.material_id

JOIN material_names mn
ON rm.material_name_id = mn.material_name_id

JOIN material_type mt
ON rm.material_type_id = mt.material_type_id

JOIN material_size ms
ON rm.material_size_id = ms.material_size_id

LEFT JOIN customer c
ON rms.customer_id = c.customer_id

WHERE rm.is_active = 1


GROUP BY
    rm.material_name_id,
    mn.material_name,
    mt.material_type_name,
    ms.size_name,
    rms.customer_id,
    c.customer_name;
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.log("getRawMaterialStock ERROR:", error);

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

rms.customer_id,

c.customer_name,

rm.material_name_id,

mn.material_name,

mt.material_type_name,

ms.size_name,

MAX(rm.unit) AS unit,

SUM(rms.current_balance) AS current_balance,


CASE
 WHEN rms.customer_id IS NULL THEN 'company'
 ELSE 'customer'
END AS owner_type


FROM raw_material_stock rms


JOIN raw_material rm
ON rms.material_id = rm.material_id


JOIN material_names mn
ON rm.material_name_id = mn.material_name_id


JOIN material_type mt
ON rm.material_type_id = mt.material_type_id


JOIN material_size ms
ON rm.material_size_id = ms.material_size_id


LEFT JOIN customer c
ON rms.customer_id = c.customer_id


WHERE rm.is_active = 1
AND rms.current_balance > 0


GROUP BY

rms.customer_id,
c.customer_name,
rm.material_name_id,
mn.material_name,
mt.material_type_name,
ms.size_name


ORDER BY mn.material_name;
    `);

    res.json(rows);
  } catch (error) {
    console.log("getProductionMaterials ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to load production materials",
      error: error.message,
    });
  }
};


const getProductionDamageMaterials = async (req, res) => {
  try {
    const { prod_in_id } = req.query;

    if (!prod_in_id) {
      return res.status(400).json({
        success: false,
        message: "Production IN ID is required",
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        rms.customer_id,
        c.customer_name,
        MIN(rm.material_id) AS material_id,
        rm.material_name_id,
        mn.material_name,
        mt.material_type_name,
        ms.size_name,
        MAX(rm.unit) AS unit,
        SUM(rms.current_balance) AS current_balance,
        CASE
          WHEN rms.customer_id IS NULL THEN 'company'
          ELSE 'customer'
        END AS owner_type
      FROM production_in pi
      JOIN products p ON pi.product_id = p.product_id
      JOIN raw_material_stock rms ON rms.current_balance > 0
      JOIN raw_material rm ON rms.material_id = rm.material_id
      JOIN material_names mn ON rm.material_name_id = mn.material_name_id
      JOIN material_type mt ON rm.material_type_id = mt.material_type_id
      JOIN material_size ms ON rm.material_size_id = ms.material_size_id
      LEFT JOIN customer c ON rms.customer_id = c.customer_id
      WHERE pi.prod_in_id = ?
        AND pi.is_active = 1
        AND rm.is_active = 1
        AND (
          LOWER(TRIM(ms.size_name)) = LOWER(TRIM(p.size))
          OR LOWER(TRIM(ms.size_name)) =
             CONCAT(LOWER(TRIM(p.size)), ' Label')
          OR LOWER(TRIM(ms.size_name)) =
             CONCAT(LOWER(TRIM(p.size)), ' Lid')
          OR (
            LOWER(TRIM(ms.size_name)) =
              CONCAT(LOWER(TRIM(p.size)), ' Handle')
            AND p.size = '5L'
          )
          OR (
            ms.size_name = 'Common'
            AND mt.material_type_name = 'Lid Type'
            AND p.size IN ('500ml', '1L', '1.5L')
          )
        )
      GROUP BY
        rms.customer_id,
        c.customer_name,
        rm.material_name_id,
        mn.material_name,
        mt.material_type_name,
        ms.size_name
      ORDER BY mt.material_type_name, mn.material_name
      `,
      [prod_in_id]
    );

    return res.status(200).json(rows);
  } catch (error) {
    console.error("Get production damage materials error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load production damage materials",
    });
  }
};


module.exports = {
  getRawMaterialStock,
  getProductionMaterials,
  getProductionDamageMaterials,
};
