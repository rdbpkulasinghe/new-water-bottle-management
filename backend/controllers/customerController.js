const db = require("../config/db");

// GET ALL CUSTOMERS
const getCustomers = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM customer ORDER BY customer_id DESC",
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// GET BY ID
const getCustomerById = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM customer WHERE customer_id=?",
      [req.params.id],
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Customer not found" });
    }

    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// ADD CUSTOMER
const addCustomer = async (req, res) => {
  try {
    const { customer_name, contact_person, phone, email, address } = req.body;

    await db.query(
      `INSERT INTO customer
      (customer_name, contact_person, phone, email, address)
      VALUES (?, ?, ?, ?, ?)`,
      [customer_name, contact_person, phone, email, address],
    );

    res.json({ message: "Customer added successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// UPDATE CUSTOMER
const updateCustomer = async (req, res) => {
  try {
    const { customer_name, contact_person, phone, email, address } = req.body;

    await db.query(
      `UPDATE customer SET
      customer_name=?,
      contact_person=?,
      phone=?,
      email=?,
      address=?
      WHERE customer_id=?`,
      [customer_name, contact_person, phone, email, address, req.params.id],
    );

    res.json({ message: "Customer updated successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE CUSTOMER
const deleteCustomer = async (req, res) => {
  try {
    await db.query("DELETE FROM customer WHERE customer_id=?", [req.params.id]);

    res.json({ message: "Customer deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  getCustomers,
  getCustomerById,
  addCustomer,
  updateCustomer,
  deleteCustomer,
};
