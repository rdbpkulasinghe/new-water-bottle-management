const db = require("../config/db");

const getAllSuppliers = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM supplier ORDER BY supplier_id DESC"
    );

    res.status(200).json(rows);

  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch all suppliers",
    });
  }
};

const getSuppliers = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM supplier WHERE is_active = 1 ORDER BY supplier_id DESC",
    );

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch suppliers",
    });
  }
};

const getSupplierById = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM supplier WHERE supplier_id=? AND is_active = 1",
      [req.params.id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch supplier",
    });
  }
};

const createSupplier = async (req, res) => {
  try {
    const { supplier_name, contact_person, phone, email, address,is_active} = req.body;

    const [result] = await db.query(
      `INSERT INTO supplier
  (
    supplier_name,
    contact_person,
    phone,
    email,
    address,
    is_active
  )
  VALUES (?, ?, ?, ?, ?, ?)`,
      [supplier_name, contact_person, phone, email, address, Number(is_active)],
    );
    res.status(201).json({
      success: true,
      message: "Supplier created successfully",
      supplier_id: result.insertId,
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to create supplier",
    });
  }
};

const updateSupplier = async (req, res) => {
  try {
    const { supplier_name, contact_person, phone, email, address, is_active } =
      req.body;

    const [result] = await db.query(
      `UPDATE supplier
       SET
       supplier_name=?,
       contact_person=?,
       phone=?,
       email=?,
       address=?,
       is_active=?
       WHERE supplier_id=?`,
      [
        supplier_name,
        contact_person,
        phone,
        email,
        address,
        Number(is_active),
        req.params.id,
      ],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Supplier updated successfully",
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to update supplier",
    });
  }
};

const deleteSupplier = async (req, res) => {
  try {
    const [result] = await db.query(
      "UPDATE supplier SET is_active = 0 WHERE supplier_id = ?",
      [req.params.id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Supplier deleted successfully",
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete supplier",
    });
  }
};

const restoreSupplier = async (req, res) => {
  try {
    const [result] = await db.query(
      "UPDATE supplier SET is_active = 1 WHERE supplier_id = ?",
      [req.params.id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Supplier not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Supplier restored successfully",
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to restore supplier",
    });
  }
};

module.exports = {
  getSuppliers,
  getAllSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  restoreSupplier,
};
