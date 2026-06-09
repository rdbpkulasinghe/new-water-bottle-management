const db = require("../config/db");

// GET ALL MATERIALS
const getMaterials = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM materials ORDER BY id DESC");

    res.status(200).json(rows);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Server Error",
    });
  }
};

// GET MATERIAL BY ID
const getMaterialById = async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM materials WHERE id = ?", [
      req.params.id,
    ]);

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Material Not Found",
      });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Server Error",
    });
  }
};

// ADD MATERIAL
const addMaterial = async (req, res) => {
  try {
    const {
      name,
      category,
      quantity,
      unit_price,
      supplier,
      received_date,
      description,
    } = req.body;

    const [result] = await db.query(
      `INSERT INTO materials
      (
        name,
        category,
        quantity,
        unit_price,
        supplier,
        received_date,
        description
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        category,
        quantity,
        unit_price,
        supplier,
        received_date,
        description,
      ],
    );

    res.status(201).json({
      success: true,
      message: "Material Added Successfully",
      materialId: result.insertId,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Server Error",
    });
  }
};

// UPDATE MATERIAL
const updateMaterial = async (req, res) => {
  try {
    const {
      name,
      category,
      quantity,
      unit_price,
      supplier,
      received_date,
      description,
    } = req.body;

    await db.query(
      `UPDATE materials
       SET
       name=?,
       category=?,
       quantity=?,
       unit_price=?,
       supplier=?,
       received_date=?,
       description=?
       WHERE id=?`,
      [
        name,
        category,
        quantity,
        unit_price,
        supplier,
        received_date,
        description,
        req.params.id,
      ],
    );

    res.status(200).json({
      success: true,
      message: "Material Updated Successfully",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Server Error",
    });
  }
};

// DELETE MATERIAL
const deleteMaterial = async (req, res) => {
  try {
    await db.query("DELETE FROM materials WHERE id = ?", [req.params.id]);

    res.status(200).json({
      success: true,
      message: "Material Deleted Successfully",
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: "Server Error",
    });
  }
};

module.exports = {
  getMaterials,
  getMaterialById,
  addMaterial,
  updateMaterial,
  deleteMaterial,
};
