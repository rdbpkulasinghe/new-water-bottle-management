const db = require("../config/db");

//
// GET ALL DELIVERIES
//
const getDeliveries = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        d.*,
        c.customer_name,
        c.phone,
        po.out_date
      FROM delivery d
      LEFT JOIN customer c ON d.customer_id = c.customer_id
      LEFT JOIN production_out po ON d.prod_out_id = po.prod_out_id
      ORDER BY d.delivery_id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch deliveries",
    });
  }
};

//
// GET DELIVERY BY ID
//
const getDeliveryById = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      `
      SELECT 
        d.*,
        c.customer_name,
        c.phone,
        c.address,
        po.out_date
      FROM delivery d
      LEFT JOIN customer c ON d.customer_id = c.customer_id
      LEFT JOIN production_out po ON d.prod_out_id = po.prod_out_id
      WHERE d.delivery_id = ?
      `,
      [id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Delivery not found",
      });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch delivery",
    });
  }
};

//
// CREATE DELIVERY
//
const createDelivery = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      prod_out_id,
      customer_id,
      delivery_date,
      vehicle_no,
      driver_name,
      status,
    } = req.body;

    // 1. Validate production_out
    const [production] = await connection.query(
      `SELECT * FROM production_out WHERE prod_out_id = ?`,
      [prod_out_id],
    );

    if (production.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Production out not found",
      });
    }

    // 2. Validate customer
    const [customer] = await connection.query(
      `SELECT * FROM customer WHERE customer_id = ?`,
      [customer_id],
    );

    if (customer.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    // 3. Insert delivery
    const [result] = await connection.query(
      `INSERT INTO delivery
      (prod_out_id, customer_id, delivery_date, vehicle_no, driver_name, status)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [
        prod_out_id,
        customer_id,
        delivery_date,
        vehicle_no,
        driver_name,
        status,
      ],
    );

    await connection.commit();

    res.status(201).json({
      success: true,
      message: "Delivery created successfully",
      delivery_id: result.insertId,
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to create delivery",
    });
  } finally {
    connection.release();
  }
};

//
// UPDATE DELIVERY STATUS
//
const updateDeliveryStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const [result] = await db.query(
      `UPDATE delivery
       SET status = ?
       WHERE delivery_id = ?`,
      [status, id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Delivery not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Delivery status updated successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to update delivery",
    });
  }
};

//
// DELETE DELIVERY
//
const deleteDelivery = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.query(
      `DELETE FROM delivery WHERE delivery_id = ?`,
      [id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Delivery not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Delivery deleted successfully",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to delete delivery",
    });
  }
};

module.exports = {
  getDeliveries,
  getDeliveryById,
  createDelivery,
  updateDeliveryStatus,
  deleteDelivery,
};
