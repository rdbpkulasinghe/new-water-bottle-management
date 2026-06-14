const db = require("../config/db");

// GET ALL MATERIALS
const getMaterials = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        rm.*,
        s.supplier_name
      FROM raw_material rm
      LEFT JOIN supplier s
      ON rm.supplier_id = s.supplier_id
      WHERE rm.is_active = 1
      ORDER BY rm.material_id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch materials",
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
const createMaterial = async (req, res) => {
  try {
    const { supplier_id, material_type, material_name, unit, unit_price } =
      req.body;

    const [result] = await db.query(
      `INSERT INTO raw_material
      (
        supplier_id,
        material_type,
        material_name,
        unit,
        unit_price,
        is_active
      )
      VALUES (?, ?, ?, ?, ?, 1)`,
      [supplier_id, material_type, material_name, unit, unit_price],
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
    });
  }
};

// UPDATE MATERIAL
const updateMaterial = async (req, res) => {
  try {
    const { supplier_id, material_type, material_name, unit, unit_price } =
      req.body;

    const [result] = await db.query(
      `UPDATE raw_material
       SET
       supplier_id=?,
       material_type=?,
       material_name=?,
       unit=?,
       unit_price=?
       WHERE material_id=?`,
      [
        supplier_id,
        material_type,
        material_name,
        unit,
        unit_price,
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
