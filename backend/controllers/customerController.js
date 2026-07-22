const db = require("../config/db");

// GET ALL CUSTOMERS
const getCustomers = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT *
      FROM customer WHERE is_active = 1
      ORDER BY customer_id DESC
    `);

    res.json(rows);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

// GET CUSTOMER BY ID
const getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      `SELECT *
       FROM customer WHERE is_active = 1
       WHERE customer_id = ?`,
      [id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

// ADD CUSTOMER
const addCustomer = async (req, res) => {
  try {
    const { customer_name, contact_person, phone, email, address } = req.body;

    await db.query(
      `INSERT INTO customer
      (
        customer_name,
        contact_person,
        phone,
        email,
        address
      )
      VALUES (?, ?, ?, ?, ?)`,
      [customer_name, contact_person, phone, email, address],
    );

    res.status(201).json({
      success: true,
      message: "Customer added successfully",
    });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

// UPDATE CUSTOMER
const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    const { customer_name, contact_person, phone, email, address } = req.body;

    const [result] = await db.query(
      `UPDATE customer
       SET
         customer_name=?,
         contact_person=?,
         phone=?,
         email=?,
         address=?
       WHERE customer_id=?`,
      [customer_name, contact_person, phone, email, address, id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    res.json({
      success: true,
      message: "Customer updated successfully",
    });
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};

// DELETE CUSTOMER
const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.query(
      "UPDATE customer SET is_active = 0 WHERE customer_id = ?",
      [id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Customer deleted successfully",
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete customer",
      error: error.message,
    });
  }
};

module.exports = {
  getCustomers,
  getCustomerById,
  addCustomer,
  updateCustomer,
  deleteCustomer,
};
