const db = require("../config/db");

//
// ======================================================
// GET ALL PRODUCTION IN (FILTER: ONLY AVAILABLE STOCK)
// ======================================================
//
const getProductionIn = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        pi.*,
        s.shift_name,
        s.start_time,
        s.end_time,
        u.username AS operator_name,

        -- TOTAL USED
        COALESCE((
          SELECT SUM(po.out_quantity)
          FROM production_out po
          WHERE po.prod_in_id = pi.prod_in_id
        ), 0) AS used_quantity,

        -- REMAINING
        (
          pi.target_quantity -
          COALESCE((
            SELECT SUM(po.out_quantity)
            FROM production_out po
            WHERE po.prod_in_id = pi.prod_in_id
          ), 0)
        ) AS remaining_quantity

      FROM production_in pi
      LEFT JOIN shift s ON pi.shift_id = s.shift_id
      LEFT JOIN users u ON pi.operator_id = u.user_id

      WHERE pi.is_active = 1

      HAVING remaining_quantity > 0

      ORDER BY pi.prod_in_id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    console.error("getProductionIn ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch production",
      error: error.message,
    });
  }
};

//
// ======================================================
// GET SINGLE PRODUCTION IN
// ======================================================
//
const getProductionInById = async (req, res) => {
  try {
    const { id } = req.params;

    const [header] = await db.query(
      `SELECT * FROM production_in WHERE prod_in_id = ?`,
      [id],
    );

    if (header.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Production not found",
      });
    }

 const [details] = await db.query(`
  SELECT 
    pd.*,
    mn.material_name,
    rm.unit,
    rm.unit_price,
    rm.material_type_id,
    rm.material_size_id
  FROM production_in_detail pd
  LEFT JOIN raw_material rm 
    ON pd.material_id = rm.material_id
  LEFT JOIN material_names mn
    ON rm.material_name_id = mn.material_name_id
  WHERE pd.prod_in_id = ?
`, [req.params.id]);

    res.status(200).json({
      header: header[0],
      details,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch production",
    });
  }
};

//
// ======================================================
// CREATE PRODUCTION IN + STOCK REDUCTION
// ======================================================
//
const createProductionIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      in_date,
      shift_id,
      operator_id,
      remarks,
      items,
      product_id,
      target_quantity,
    } = req.body;

    const [result] = await connection.query(
      `INSERT INTO production_in
      (in_date, shift_id, operator_id, remarks, product_id, target_quantity)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [in_date, shift_id, operator_id, remarks, product_id, target_quantity],
    );

    const prod_in_id = result.insertId;

    for (let item of items) {
      const { material_id, quantity } = item;

      await connection.query(
        `INSERT INTO production_in_detail
        (prod_in_id, material_id, quantity)
        VALUES (?, ?, ?)`,
        [prod_in_id, material_id, quantity],
      );

      const [stock] = await connection.query(
        `SELECT * FROM raw_material_stock WHERE material_id = ?`,
        [material_id],
      );

      if (stock.length === 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Stock not found for material_id ${material_id}`,
        });
      }

      const currentStock = stock[0].current_balance;

      if (currentStock < quantity) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: `Not enough stock for material_id ${material_id}`,
        });
      }

      await connection.query(
        `UPDATE raw_material_stock
         SET total_issue_qty = total_issue_qty + ?,
             current_balance = current_balance - ?
         WHERE material_id = ?`,
        [quantity, quantity, material_id],
      );
    }

    await connection.commit();

    res.status(201).json({
      success: true,
      message: "Production created successfully",
      prod_in_id,
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to create production",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

//
// ======================================================
// DELETE PRODUCTION IN
// ======================================================
//
const deleteProductionIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    await connection.query(
      `DELETE FROM production_in_detail WHERE prod_in_id = ?`,
      [id],
    );

    await connection.query(
      `DELETE FROM production_in WHERE prod_in_id = ?`,
      [id],
    );

    await connection.commit();

    res.status(200).json({
      success: true,
      message: "Production deleted successfully",
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete production",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

//
// ======================================================
// STATUS UPDATE
// ======================================================
//
const STATUS_FLOW = {
  PENDING: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

const updateProductionStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const [rows] = await db.query(
    `SELECT status FROM production_in WHERE prod_in_id = ?`,
    [id],
  );

  if (!rows.length) {
    return res.status(404).json({ message: "Not found" });
  }

  const current = rows[0].status;

  if (!STATUS_FLOW[current]?.includes(status)) {
    return res.status(400).json({
      message: `Invalid transition: ${current} → ${status}`,
    });
  }

  await db.query(
    `UPDATE production_in SET status = ? WHERE prod_in_id = ?`,
    [status, id],
  );

  res.json({ success: true });
};

module.exports = {
  getProductionIn,
  getProductionInById,
  createProductionIn,
  deleteProductionIn,
  updateProductionStatus,
};