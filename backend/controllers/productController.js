const db = require("../config/db");

// GET ALL PRODUCTS
exports.getProducts = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT * FROM products ORDER BY product_id DESC",
    );

    res.json(rows);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GET SINGLE PRODUCT

exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query("SELECT * FROM products WHERE product_id=?", [
      id,
    ]);

    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// CREATE PRODUCT

exports.createProduct = async (req, res) => {
  try {
    const { product_name, size, status } = req.body;

    const [result] = await db.query(
      `INSERT INTO products
            (product_name,size,status)
            VALUES(?,?,?)`,

      [product_name, size, status ?? 1],
    );

    res.status(201).json({
      message: "Product created successfully",
      product_id: result.insertId,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// UPDATE PRODUCT

exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const { product_name, size, status } = req.body;

    await db.query(
      `UPDATE products SET
            product_name=?,
            size=?,
            status=?
            WHERE product_id=?`,

      [product_name, size, status, id],
    );

    res.json({
      message: "Product updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// DELETE PRODUCT

exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    await db.query("DELETE FROM products WHERE product_id=?", [id]);

    res.json({
      message: "Product deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
