const db = require("../config/db");
const updateProductionStatus = require("./utils/updateProductionStatus");

const getProductionOut = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        po.prod_out_id,
        po.prod_in_id,
        po.product_id,
        po.product_type,
        po.out_quantity,
        po.out_date,
        po.remarks,
        po.created_at,

        pi.target_quantity,
        pi.in_date,

        -- USED QTY (SEPARATE BY PRODUCT TYPE)
        (
          SELECT COALESCE(SUM(out_quantity),0)
          FROM production_out
          WHERE prod_in_id = po.prod_in_id
          AND product_type = po.product_type
          AND is_active = 1
        ) AS used_quantity,


        -- REMAINING QTY (PER TYPE)
        CASE

        -- LABEL REMAINING
        WHEN po.product_type = 1 THEN
        (
            (
              SELECT COALESCE(SUM(out_quantity),0)
              FROM production_out
              WHERE prod_in_id = po.prod_in_id
              AND product_type = 2
              AND is_active = 1
            )
            -
            (
              SELECT COALESCE(SUM(out_quantity),0)
              FROM production_out
              WHERE prod_in_id = po.prod_in_id
              AND product_type = 1
              AND is_active = 1
            )
        )


        -- BOTTLE REMAINING
        WHEN po.product_type = 2 THEN
        (
            pi.target_quantity -
            (
              SELECT COALESCE(SUM(out_quantity),0)
              FROM production_out
              WHERE prod_in_id = po.prod_in_id
              AND product_type = 2
              AND is_active = 1
            )
        )


        ELSE 0

        END AS remaining_quantity
      FROM production_out po
      LEFT JOIN production_in pi
        ON po.prod_in_id = pi.prod_in_id
      WHERE po.is_active = 1
      ORDER BY po.prod_out_id DESC
    `);

    res.json(rows);
  } catch (err) {
    res.status(500).json({
      message: err.message,
    });
  }
};
// ======================================================
// CREATE PRODUCTION OUT (LABEL ONLY -> STOCK UPDATE)
// ======================================================
const createProductionOut = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { prod_in_id, product_type, out_quantity, out_date, remarks } =
      req.body;

    // 1. GET PRODUCTION IN
    const [rows] = await connection.query(
      `SELECT product_id, target_quantity
       FROM production_in
       WHERE prod_in_id = ?`,
      [prod_in_id],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: "Production IN not found" });
    }

    const product_id = rows[0].product_id;
    const target = Number(rows[0].target_quantity);

    // 2. USED QTY (SEPARATE BY TYPE)
    const [usedRows] = await connection.query(
      `SELECT COALESCE(SUM(out_quantity),0) AS usedQty
       FROM production_out
       WHERE prod_in_id = ?
       AND product_type = ?`,
      [prod_in_id, product_type],
    );

    const usedQty = Number(usedRows[0].usedQty || 0);

    // 3. VALIDATION
    if (usedQty + Number(out_quantity) > target) {
      await connection.rollback();
      return res.status(400).json({
        message: `Limit exceeded! Remaining: ${target - usedQty}`,
      });
    }

    // 4. INSERT PRODUCTION OUT
    await connection.query(
      `INSERT INTO production_out
      (prod_in_id, product_id, product_type, out_quantity, out_date, remarks)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [prod_in_id, product_id, product_type, out_quantity, out_date, remarks],
    );

    // 5. UPDATE FINISHED GOODS STOCK (ONLY LABEL = 1)
    if (Number(product_type) === 1) {
      const [stock] = await connection.query(
        `SELECT * FROM finished_goods_stock WHERE product_id = ?`,
        [product_id],
      );

      if (stock.length === 0) {
        await connection.query(
          `INSERT INTO finished_goods_stock
           (product_id, out_quantity, current_balance)
           VALUES (?, ?, ?)`,
          [product_id, out_quantity, out_quantity],
        );
      } else {
        await connection.query(
          `UPDATE finished_goods_stock
           SET
             out_quantity = out_quantity + ?,
             current_balance = current_balance + ?
           WHERE product_id = ?`,
          [out_quantity, out_quantity, product_id],
        );
      }
    }

    await connection.commit();
    await updateProductionStatus(prod_in_id);

    res.json({ success: true, message: "Production Out Created" });
  } catch (err) {
    await connection.rollback();
    res.status(500).json({ message: err.message });
  } finally {
    connection.release();
  }
};

// ======================================================
// UPDATE PRODUCTION OUT (FIXED STOCK REVERSE)
// ======================================================
const updateProductionOut = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const { prod_in_id, product_type, out_quantity, out_date, remarks } =
      req.body;

    // 1. CURRENT RECORD
    const [currentRows] = await connection.query(
      `SELECT * FROM production_out WHERE prod_out_id = ?`,
      [id],
    );

    if (currentRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: "Not found" });
    }

    const current = currentRows[0];

    // 2. PRODUCTION IN
    const [rows] = await connection.query(
      `SELECT product_id, target_quantity
       FROM production_in
       WHERE prod_in_id = ?`,
      [prod_in_id],
    );

    const product_id = rows[0].product_id;
    const target = Number(rows[0].target_quantity);

    // 3. USED QTY (EXCLUDE CURRENT)
    const [usedRows] = await connection.query(
      `SELECT COALESCE(SUM(out_quantity),0) AS usedQty
       FROM production_out
       WHERE prod_in_id = ?
       AND product_type = ?
       AND prod_out_id != ?`,
      [prod_in_id, product_type, id],
    );

    const usedQty = Number(usedRows[0].usedQty || 0);

    if (usedQty + Number(out_quantity) > target) {
      await connection.rollback();
      return res.status(400).json({
        message: `Limit exceeded! Remaining: ${target - usedQty}`,
      });
    }

    // 4. REVERSE OLD STOCK (if old was label)
    if (Number(current.product_type) === 1) {
      await connection.query(
        `UPDATE finished_goods_stock
         SET
           out_quantity = out_quantity - ?,
           current_balance = current_balance - ?
         WHERE product_id = ?`,
        [current.out_quantity, current.out_quantity, current.product_id],
      );
    }

    // 5. UPDATE PRODUCTION OUT
    await connection.query(
      `UPDATE production_out
       SET
         prod_in_id = ?,
         product_id = ?,
         product_type = ?,
         out_quantity = ?,
         out_date = ?,
         remarks = ?
       WHERE prod_out_id = ?`,
      [
        prod_in_id,
        product_id,
        product_type,
        out_quantity,
        out_date,
        remarks,
        id,
      ],
    );

    // 6. APPLY NEW STOCK (if label)
    if (Number(product_type) === 1) {
      const [stock] = await connection.query(
        `SELECT * FROM finished_goods_stock WHERE product_id = ?`,
        [product_id],
      );

      if (stock.length === 0) {
        await connection.query(
          `INSERT INTO finished_goods_stock
           (product_id, out_quantity, current_balance)
           VALUES (?, ?, ?)`,
          [product_id, out_quantity, out_quantity],
        );
      } else {
        await connection.query(
          `UPDATE finished_goods_stock
           SET
             out_quantity = out_quantity + ?,
             current_balance = current_balance + ?
           WHERE product_id = ?`,
          [out_quantity, out_quantity, product_id],
        );
      }
    }

    await connection.commit();
    await updateProductionStatus(prod_in_id);


    res.json({ success: true, message: "Updated Successfully" });
  } catch (err) {
    await connection.rollback();
    res.status(500).json({ message: err.message });
  } finally {
    connection.release();
  }
};

const deleteProductionOut = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.query(
      "UPDATE production_out SET is_active = 0 WHERE prod_out_id = ?",
      [id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: "Production out not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Production out deleted successfully",
    });
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete production out",
      error: error.message,
    });
  }
};

const ExcelJS = require("exceljs");

const exportMonthlyProductionOut = async (req, res) => {
  try {
    const { month } = req.query;

    if (!month) {
      return res.status(400).json({
        success: false,
        message: "Month is required",
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        po.prod_out_id,
        po.prod_in_id,
        po.product_id,
        po.product_type,
        po.out_quantity,
        po.out_date,
        po.remarks,

        pi.target_quantity,
        pi.in_date,

        (
          SELECT COALESCE(SUM(out_quantity),0)
          FROM production_out
          WHERE prod_in_id = po.prod_in_id
          AND product_type = po.product_type
          AND is_active = 1
        ) AS used_quantity,

        CASE
          WHEN po.product_type = 1 THEN
          (
            (
              SELECT COALESCE(SUM(out_quantity),0)
              FROM production_out
              WHERE prod_in_id = po.prod_in_id
              AND product_type = 2
              AND is_active = 1
            )
            -
            (
              SELECT COALESCE(SUM(out_quantity),0)
              FROM production_out
              WHERE prod_in_id = po.prod_in_id
              AND product_type = 1
              AND is_active = 1
            )
          )

          WHEN po.product_type = 2 THEN
          (
            pi.target_quantity -
            (
              SELECT COALESCE(SUM(out_quantity),0)
              FROM production_out
              WHERE prod_in_id = po.prod_in_id
              AND product_type = 2
              AND is_active = 1
            )
          )

          ELSE 0
        END AS remaining_quantity

      FROM production_out po
      LEFT JOIN production_in pi
        ON po.prod_in_id = pi.prod_in_id

      WHERE po.is_active = 1
      AND DATE_FORMAT(po.out_date, '%Y-%m') = ?

      ORDER BY po.out_date DESC
      `,
      [month],
    );

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Production Out Report");

    worksheet.columns = [
      { header: "Production Out ID", key: "prod_out_id", width: 20 },
      { header: "Production In ID", key: "prod_in_id", width: 20 },
      { header: "Product ID", key: "product_id", width: 20 },
      { header: "Product Type", key: "product_type", width: 20 },
      { header: "Out Quantity", key: "out_quantity", width: 20 },
      { header: "Used Quantity", key: "used_quantity", width: 20 },
      { header: "Remaining Quantity", key: "remaining_quantity", width: 22 },
      { header: "Target Quantity", key: "target_quantity", width: 20 },
      { header: "Out Date", key: "out_date", width: 20 },
      { header: "Remarks", key: "remarks", width: 30 },
    ];

    rows.forEach((row) => {
      worksheet.addRow({
        prod_out_id: row.prod_out_id,
        prod_in_id: row.prod_in_id,
        product_id: row.product_id,
        product_type: row.product_type === 1 ? "Label" : "Bottle",
        out_quantity: row.out_quantity,
        used_quantity: row.used_quantity,
        remaining_quantity: row.remaining_quantity,
        target_quantity: row.target_quantity,
        out_date: row.out_date ? row.out_date.toISOString().split("T")[0] : "",
        remarks: row.remarks,
      });
    });

    worksheet.getRow(1).font = {
      bold: true,
    };

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=Production_Out_Report_${month}.xlsx`,
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to export report",
      error: error.message,
    });
  }
};

module.exports = {
  getProductionOut,
  createProductionOut,
  updateProductionOut,
  deleteProductionOut,
  exportMonthlyProductionOut,
};
