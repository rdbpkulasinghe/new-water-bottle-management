const db = require("../config/db");

const getProductionIn = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        pi.*,
        s.shift_name,
        p.size,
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
      LEFT JOIN products p
  ON pi.product_id = p.product_id

      WHERE pi.is_active = 1

      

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

const getProductionInById = async (req, res) => {
  try {
    const { id } = req.params;

    const [header] = await db.query(
      `
      SELECT
        pi.*,
        p.product_name,
        p.size
      FROM production_in pi
      LEFT JOIN products p
        ON pi.product_id = p.product_id
      WHERE pi.prod_in_id = ?
      `,
      [id],
    );

    if (header.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Production not found",
      });
    }

    const [details] = await db.query(
      `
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
      `,
      [id],
    );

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

const createProductionIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      production_type,
      filling_id,
      in_date,
      shift_id,
      operator_id,
      remarks,
      items,
      product_id,
      target_quantity,
      batch_number,
    } = req.body;

    // GET BATCH NUMBER MODE FROM DATABASE
    const [batchSettings] = await connection.query(
      "SELECT batch_mode FROM batch_number_settings ORDER BY id ASC LIMIT 1",
    );

    const batchMode = batchSettings[0]?.batch_mode || "DATE";

    let finalBatchNumber = "";

    if (batchMode === "DATE") {
      finalBatchNumber = String(in_date).replaceAll("-", "");
    } else if (batchMode === "MANUAL") {
      finalBatchNumber = String(batch_number || "").trim();

      if (!finalBatchNumber) {
        await connection.rollback();

        return res.status(400).json({
          message: "Batch Number is required",
        });
      }
    }
    // =========================
    // BASIC VALIDATION
    // =========================

    if (!production_type) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Production type is required",
      });
    }

    if (!["NORMAL", "FILLING"].includes(production_type)) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Invalid production type",
      });
    }

    if (production_type === "FILLING" && !filling_id) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Filling ID is required for filling production",
      });
    }

    if (production_type === "NORMAL" && !product_id) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Product is required for normal production",
      });
    }

    // =========================
    // MATERIAL VALIDATION
    // =========================

    // NORMAL production requires at least one material
    if (production_type === "NORMAL") {
      if (!Array.isArray(items) || items.length === 0) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "At least one material is required",
        });
      }
    }

    // FILLING production can have zero materials
    if (production_type === "FILLING") {
      if (!Array.isArray(items)) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Invalid materials data",
        });
      }
    }

    // =========================
    // FILLING VALIDATION
    // =========================

    if (production_type === "FILLING") {
      const [fillingRows] = await connection.query(
        `
        SELECT
          filling_id,
          customer_id,
          product_id,
          quantity,
          status
        FROM filling
        WHERE filling_id = ?
        LIMIT 1
        `,
        [filling_id],
      );

      if (fillingRows.length === 0) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Filling record not found",
        });
      }

      const filling = fillingRows[0];

      // Only PENDING filling can be converted
      // into Production IN

      if (filling.status !== "PENDING") {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "This filling record is already processed",
        });
      }
    }

    // =========================
    // CREATE PRODUCTION IN
    // =========================

    const [result] = await connection.query(
      `
      INSERT INTO production_in
      (
        production_type,
        filling_id,
        in_date,
        batch_number,
        shift_id,
        operator_id,
        remarks,
        product_id,
        target_quantity
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        production_type,
        production_type === "FILLING" ? filling_id : null,
        in_date,
        finalBatchNumber,
        shift_id,
        operator_id,
        remarks,
        product_id,
        target_quantity,
      ],
    );

    const prod_in_id = result.insertId;

    // =========================
    // MATERIAL STOCK ISSUE
    // =========================

    for (let item of items) {
      const { material_name_id, customer_id, quantity } = item;

      let remainingQty = Number(quantity);

      if (!material_name_id || !quantity || Number(quantity) <= 0) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: "Invalid material quantity",
        });
      }

      // =========================
      // FIFO STOCK FIND
      // =========================

      const [stocks] = await connection.query(
        `
        SELECT
          rms.stock_id,
          rms.material_id,
          rms.current_balance

        FROM raw_material_stock rms

        JOIN raw_material rm
          ON rms.material_id = rm.material_id

        WHERE rm.material_name_id = ?

          AND rms.current_balance > 0

          AND (
            (? IS NULL AND rms.customer_id IS NULL)

            OR

            rms.customer_id = ?
          )

        ORDER BY rms.stock_id ASC
        `,
        [material_name_id, customer_id, customer_id],
      );

      // =========================
      // TOTAL STOCK
      // =========================

      const totalStock = stocks.reduce(
        (sum, stock) => sum + Number(stock.current_balance),
        0,
      );

      if (totalStock < Number(quantity)) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: `Not enough stock for material ${material_name_id}`,
        });
      }

      // =========================
      // FIFO ISSUE
      // =========================

      for (const stock of stocks) {
        if (remainingQty <= 0) break;

        const issueQty =
          Number(stock.current_balance) >= remainingQty
            ? remainingQty
            : Number(stock.current_balance);

        // Production IN DETAIL

        await connection.query(
          `
          INSERT INTO production_in_detail
          (
            prod_in_id,
            material_id,
            quantity
          )
          VALUES (?, ?, ?)
          `,
          [prod_in_id, stock.material_id, issueQty],
        );

        // Update Raw Material Stock

        await connection.query(
          `
          UPDATE raw_material_stock

          SET
            total_issue_qty =
              total_issue_qty + ?,

            current_balance =
              current_balance - ?

          WHERE stock_id = ?
          `,
          [issueQty, issueQty, stock.stock_id],
        );

        remainingQty -= issueQty;
      }
    }

    // =========================
    // UPDATE FILLING STATUS
    // =========================

    if (production_type === "FILLING") {
      await connection.query(
        `
        UPDATE filling
        SET status = 'IN_PROGRESS'
        WHERE filling_id = ?
        `,
        [filling_id],
      );
    }

    // =========================
    // COMMIT
    // =========================

    await connection.commit();

    res.status(201).json({
      success: true,
      message:
        production_type === "FILLING"
          ? "Filling production created successfully"
          : "Production created successfully",

      prod_in_id,

      production_type,

      filling_id: production_type === "FILLING" ? filling_id : null,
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

const deleteProductionIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    // 1. CHECK PRODUCTION EXISTS

    const [production] = await connection.query(
      `
      SELECT *
      FROM production_in
      WHERE prod_in_id = ?
      AND is_active = 1
      `,
      [id],
    );

    if (production.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Production not found",
      });
    }

    // 2. CHECK PRODUCTION OUT

    const [outRows] = await connection.query(
      `
      SELECT 
      COALESCE(SUM(out_quantity),0) AS total_out

      FROM production_out

      WHERE prod_in_id = ?

      `,
      [id],
    );

    const totalOut = Number(outRows[0].total_out);

    if (totalOut > 0) {
      // Production OUT already exists
      // Therefore, don't delete and don't restore stock.
      // Just mark Production IN as CANCELLED.

      await connection.query(
        `
    UPDATE production_in
    SET status = 'CANCELLED'
    WHERE prod_in_id = ?
    `,
        [id],
      );

      // If this is a filling production,
      // also cancel the related filling record.

      if (
        production[0].production_type === "FILLING" &&
        production[0].filling_id
      ) {
        await connection.query(
          `
      UPDATE filling
      SET status = 'CANCELLED'
      WHERE filling_id = ?
      `,
          [production[0].filling_id],
        );
      }

      await connection.commit();

      return res.status(200).json({
        success: true,
        action: "CANCELLED",
        message: "Production cancelled because Production OUT already exists.",
      });
    }

    // 3. GET USED MATERIALS

    const [details] = await connection.query(
      `
      SELECT 
      material_id,
      quantity

      FROM production_in_detail

      WHERE prod_in_id = ?

      `,
      [id],
    );

    // 4. RETURN RAW MATERIAL STOCK

    for (const item of details) {
      await connection.query(
        `
        UPDATE raw_material_stock

        SET
        total_issue_qty = total_issue_qty - ?,

        current_balance = current_balance + ?

        WHERE material_id = ?

        `,
        [item.quantity, item.quantity, item.material_id],
      );
    }

    // 5. DELETE PRODUCTION DETAILS

    await connection.query(
      `
      DELETE FROM production_in_detail

      WHERE prod_in_id = ?

      `,
      [id],
    );
    // 5.5. RESET FILLING STATUS
    if (
      production[0].production_type === "FILLING" &&
      production[0].filling_id
    ) {
      await connection.query(
        `
      UPDATE filling
      SET status = 'PENDING'
      WHERE filling_id = ?
    `,
        [production[0].filling_id],
      );
    }
    // 6. SOFT DELETE HEADER

    await connection.query(
      `
      UPDATE production_in

      SET is_active = 0

      WHERE prod_in_id = ?

      `,
      [id],
    );

    await connection.commit();

    res.status(200).json({
      success: true,

      message: "Production deleted and stock restored",
    });
  } catch (error) {
    await connection.rollback();

    console.log(error);

    res.status(500).json({
      success: false,

      message: error.message,
    });
  } finally {
    connection.release();
  }
};

const STATUS_FLOW = {
  PENDING: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

const updateProductionIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const {
      in_date,
      shift_id,
      operator_id,
      remarks,
      items,
      product_id,
      target_quantity,
    } = req.body;

    // 1. GET OLD DETAILS
    const [oldDetails] = await connection.query(
      `
      SELECT 
        material_id,
        quantity
      FROM production_in_detail
      WHERE prod_in_id = ?
      `,
      [id],
    );

    // 2. RETURN OLD STOCK
    for (const item of oldDetails) {
      await connection.query(
        `
        UPDATE raw_material_stock
        SET
        total_issue_qty = total_issue_qty - ?,
        current_balance = current_balance + ?

        WHERE material_id = ?
        `,
        [item.quantity, item.quantity, item.material_id],
      );
    }

    // 3. REMOVE OLD DETAILS

    await connection.query(
      `
      DELETE FROM production_in_detail
      WHERE prod_in_id = ?
      `,
      [id],
    );

    // 4. UPDATE HEADER

    await connection.query(
      `
      UPDATE production_in
      SET
      in_date=?,
      shift_id=?,
      operator_id=?,
      remarks=?,
      product_id=?,
      target_quantity=?

      WHERE prod_in_id=?
      `,
      [
        in_date,
        shift_id,
        operator_id,
        remarks,
        product_id,
        target_quantity,
        id,
      ],
    );

    // 5. INSERT NEW MATERIALS (FIFO)

    for (const item of items) {
      const { material_name_id, quantity } = item;

      let remainingQty = quantity;

      const [stocks] = await connection.query(
        `
        SELECT
          rms.stock_id,
          rms.material_id,
          rms.current_balance

        FROM raw_material_stock rms

        JOIN raw_material rm
        ON rms.material_id = rm.material_id

        WHERE rm.material_name_id = ?
        AND rms.current_balance > 0

        ORDER BY rms.stock_id ASC

        `,
        [material_name_id],
      );

      const totalStock = stocks.reduce((sum, s) => sum + s.current_balance, 0);

      if (totalStock < quantity) {
        await connection.rollback();

        return res.status(400).json({
          message: "Not enough stock",
        });
      }

      for (const stock of stocks) {
        if (remainingQty <= 0) break;

        let issueQty =
          stock.current_balance >= remainingQty
            ? remainingQty
            : stock.current_balance;

        await connection.query(
          `
          INSERT INTO production_in_detail
          (
          prod_in_id,
          material_id,
          quantity
          )

          VALUES(?,?,?)
          `,
          [id, stock.material_id, issueQty],
        );

        await connection.query(
          `
          UPDATE raw_material_stock

          SET
          total_issue_qty = total_issue_qty + ?,
          current_balance = current_balance - ?

          WHERE stock_id=?

          `,
          [issueQty, issueQty, stock.stock_id],
        );

        remainingQty -= issueQty;
      }
    }

    await connection.commit();

    res.json({
      success: true,
      message: "Production updated successfully",
    });
  } catch (error) {
    await connection.rollback();

    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection.release();
  }
};

const updateProductionStatus = async (req, res) => {
  console.log("🔥 SYNC updateProductionStatus IS RUNNING");

  const { id } = req.params;
  const { status } = req.body;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // ==========================================
    // 1. GET PRODUCTION
    // ==========================================

    const [rows] = await connection.query(
      `
      SELECT
        status,
        filling_id,
        production_type
      FROM production_in
      WHERE prod_in_id = ?
      `,
      [id],
    );

    if (!rows.length) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Production not found",
      });
    }

    const current = rows[0].status;
    const fillingId = rows[0].filling_id;
    const productionType = rows[0].production_type;

    // ==========================================
    // 2. VALIDATE STATUS TRANSITION
    // ==========================================

    if (!STATUS_FLOW[current]?.includes(status)) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: `Invalid transition: ${current} → ${status}`,
      });
    }

    // ==========================================
    // 3. UPDATE PRODUCTION
    // ==========================================

    await connection.query(
      `
      UPDATE production_in
      SET status = ?
      WHERE prod_in_id = ?
      `,
      [status, id],
    );

    // ==========================================
    // 4. UPDATE RELATED FILLING
    // ==========================================

    if (productionType === "FILLING" && fillingId) {
      const [fillingResult] = await connection.query(
        `
        UPDATE filling
        SET status = ?
        WHERE filling_id = ?
        `,
        [status, fillingId],
      );

      if (fillingResult.affectedRows === 0) {
        throw new Error(
          `Filling record ${fillingId} not found for production ${id}`,
        );
      }
    }

    // ==========================================
    // 5. COMPLETED → CREATE PRODUCTION OUT
    // ==========================================

    if (status === "COMPLETED") {
      await connection.query(
        `
    INSERT INTO production_out
      (
        prod_in_id,
        batch_number,
        out_date,
        remarks,
        created_at
      )
    SELECT
      prod_in_id,
      batch_number,
      in_date,
      remarks,
      NOW()
    FROM production_in
    WHERE prod_in_id = ?
    `,
        [id],
      );
    }

    // ==========================================
    // 6. COMMIT
    // ==========================================

    await connection.commit();

    console.log(`✅ Production ${id} updated: ${current} → ${status}`);

    if (productionType === "FILLING") {
      console.log(`✅ Filling ${fillingId} synchronized: ${status}`);
    }

    return res.json({
      success: true,
      message: "Production status updated successfully",
      status,
    });
  } catch (error) {
    await connection.rollback();

    console.error("❌ Update production status error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection.release();
  }
};

const ExcelJS = require("exceljs");

const exportMonthlyProduction = async (req, res) => {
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
        pi.prod_in_id,
        pi.in_date,
        pi.target_quantity,
        pi.status,
        pi.remarks,

        s.shift_name,
        u.username AS operator_name,

        COALESCE((
          SELECT SUM(po.out_quantity)
          FROM production_out po
          WHERE po.prod_in_id = pi.prod_in_id
        ),0) AS used_quantity,

        (
          pi.target_quantity -
          COALESCE((
            SELECT SUM(po.out_quantity)
            FROM production_out po
            WHERE po.prod_in_id = pi.prod_in_id
          ),0)
        ) AS remaining_quantity

      FROM production_in pi
      LEFT JOIN shift s
        ON pi.shift_id = s.shift_id
      LEFT JOIN users u
        ON pi.operator_id = u.user_id

      WHERE pi.is_active = 1
        AND DATE_FORMAT(pi.in_date, '%Y-%m') = ?

      ORDER BY pi.in_date DESC
      `,
      [month],
    );

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Production Report");

    worksheet.columns = [
      { header: "Production ID", key: "prod_in_id", width: 18 },
      { header: "Date", key: "date", width: 18 },
      { header: "Shift", key: "shift_name", width: 20 },
      { header: "Operator", key: "operator_name", width: 25 },
      { header: "Target Qty", key: "target_quantity", width: 18 },
      { header: "Status", key: "status", width: 18 },
      { header: "Remarks", key: "remarks", width: 30 },
    ];

    rows.forEach((row) => {
      worksheet.addRow({
        prod_in_id: row.prod_in_id,
        date: row.in_date.toISOString().split("T")[0],
        shift_name: row.shift_name,
        operator_name: row.operator_name,
        target_quantity: row.target_quantity,
        status: row.status,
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
      `attachment; filename=Production_Report_${month}.xlsx`,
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
  getProductionIn,
  getProductionInById,
  createProductionIn,
  deleteProductionIn,
  updateProductionIn,
  updateProductionStatus,
  exportMonthlyProduction,
};
