const db = require("../config/db");

// GET ALL PRODUCTS
const getProducts = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        p.product_id,
        p.product_name,
        p.size
      FROM products p
      ORDER BY p.product_id DESC
    `);

    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET SINGLE PRODUCT
const getProductById = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT * FROM products WHERE product_id = ?`,
      [req.params.id],
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(rows[0]);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// CREATE PRODUCT
const createProduct = async (req, res) => {
  try {
    const { product_name, size } = req.body;

    const [result] = await db.query(
      `INSERT INTO products (product_name, size)
       VALUES (?, ?)`,
      [product_name, size],
    );

    res.json({
      message: "Product created successfully",
      product_id: result.insertId,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// UPDATE PRODUCT
const updateProduct = async (req, res) => {
  try {
    const { product_name, size } = req.body;

    await db.query(
      `UPDATE products
       SET product_name = ?, size = ?
       WHERE product_id = ?`,
      [product_name, size, req.params.id],
    );

    res.json({ message: "Product updated successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

// DELETE PRODUCT (soft delete recommended)
const deleteProduct = async (req, res) => {
  try {
    await db.query(`UPDATE products SET status = 0 WHERE product_id = ?`, [
      req.params.id,
    ]);

    res.json({ message: "Product deleted (soft delete)" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Server Error" });
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
