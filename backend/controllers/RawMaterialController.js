const db = require("../config/db");

const getMaterials = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        rm.*,
        s.supplier_name,
        mt.material_type_name,
        ms.size_name,
        mn.material_name,

        rm.customer_id,
        c.customer_name,

        CASE 
          WHEN rm.customer_id IS NULL THEN 'Company'
          ELSE c.customer_name
        END AS owner_name,

        CASE 
          WHEN rm.customer_id IS NULL THEN 'company'
          ELSE 'customer'
        END AS owner_type

      FROM raw_material rm

      LEFT JOIN supplier s 
        ON rm.supplier_id = s.supplier_id

      LEFT JOIN material_type mt 
        ON rm.material_type_id = mt.material_type_id

      LEFT JOIN material_size ms 
        ON rm.material_size_id = ms.material_size_id

      LEFT JOIN material_names mn 
        ON rm.material_name_id = mn.material_name_id

      LEFT JOIN customer c
        ON rm.customer_id = c.customer_id

      WHERE rm.is_active = 1

      ORDER BY rm.material_id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch materials",
      error: error.message,
    });
  }
};

// GET MATERIAL BY ID
const getMaterialById = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT * FROM raw_material
       WHERE material_id = ? AND is_active = 1`,
      [req.params.id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Material not found",
      });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch material",
    });
  }
};

// CREATE MATERIAL
// CREATE MATERIAL
const createMaterial = async (req, res) => {
  try {
    const {
      supplier_id,
      material_type_id,
      material_size_id,
      material_name_id,
      unit,
      unit_price,
      customer_id,
    } = req.body;

    const [result] = await db.query(
      `INSERT INTO raw_material
      (
        supplier_id,
        material_type_id,
        material_size_id,
        material_name_id,
        unit,
        unit_price,
        customer_id,
        is_active
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        supplier_id,
        material_type_id,
        material_size_id,
        material_name_id,
        unit,
        unit_price,
        customer_id || null,
      ],
    );

    res.status(201).json({
      success: true,
      message: "Material created successfully",
      material_id: result.insertId,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to create material",
      error: error.message,
    });
  }
};

// UPDATE MATERIAL
// UPDATE MATERIAL
const updateMaterial = async (req, res) => {
  try {
    const {
      supplier_id,
      material_type_id,
      material_size_id,
      material_name_id,
      unit,
      unit_price,
      customer_id,
    } = req.body;

    const [result] = await db.query(
      `UPDATE raw_material
       SET
       supplier_id=?,
       material_type_id=?,
       material_size_id=?,
       material_name_id=?,
       unit=?,
       unit_price=?,
       customer_id=?
       WHERE material_id=?`,
      [
        supplier_id,
        material_type_id,
        material_size_id,
        material_name_id,
        unit,
        unit_price,
        customer_id || null,
        req.params.id,
      ],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Material not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Material updated successfully",
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to update material",
      error: error.message,
    });
  }
};

// DELETE MATERIAL
const deleteMaterial = async (req, res) => {
  try {
    const [result] = await db.query(
      "UPDATE raw_material SET is_active = 0 WHERE material_id = ?",
      [req.params.id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Material not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Material deleted successfully",
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete material",
    });
  }
};

module.exports = {
  getMaterials,
  getMaterialById,
  createMaterial,
  updateMaterial,
  deleteMaterial,
};
