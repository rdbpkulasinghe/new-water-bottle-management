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

    const [damageRows] = await db.query(
      `
    SELECT additional_qty
    FROM production_lid_damage
    WHERE prod_in_id = ?
    `,
      [id],
    );

    res.status(200).json({
      header: header[0],
      details,
      additional_lid_qty: Number(damageRows[0]?.additional_qty || 0),
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch production",
    });
  }
};


const getAutomaticMaterialId = async (connection, typeName, sizeName) => {
  const [rows] = await connection.query(
    `
    SELECT
      rm.material_id
    FROM raw_material rm
    JOIN material_type mt
      ON rm.material_type_id = mt.material_type_id
    JOIN material_size ms
      ON rm.material_size_id = ms.material_size_id
    WHERE TRIM(mt.material_type_name) = ?
      AND TRIM(ms.size_name) = ?
      AND rm.is_active = 1
      AND rm.customer_id IS NULL
    ORDER BY
      CASE
        WHEN EXISTS (
          SELECT 1
          FROM raw_material_stock rms
          WHERE rms.material_id = rm.material_id
            AND rms.customer_id IS NULL
            AND rms.current_balance > 0
        ) THEN 0
        ELSE 1
      END ASC,
      rm.material_id DESC
    LIMIT 1
    `,
    [typeName, sizeName],
  );

  if (rows.length === 0) {
    throw new Error(
      `${typeName} - ${sizeName} material not found`
    );
  }

  return Number(rows[0].material_id);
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

    // =========================================
    // BASIC VALIDATION
    // =========================================

    if (!production_type || !["NORMAL", "FILLING"].includes(production_type)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid production type",
      });
    }

    if (production_type === "NORMAL" && !product_id) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Product is required for normal production",
      });
    }

    if (!Array.isArray(items)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid materials data",
      });
    }

    if (production_type === "NORMAL" && items.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "At least one material is required",
      });
    }

    if (production_type === "FILLING" && !filling_id) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Filling ID is required for filling production",
      });
    }

    // =========================================
    // BATCH NUMBER
    // =========================================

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
          success: false,
          message: "Batch Number is required",
        });
      }
    }

    // =========================================
    // FILLING VALIDATION
    // =========================================

    if (production_type === "FILLING") {
      const [fillingRows] = await connection.query(
        `
        SELECT filling_id, customer_id, product_id, quantity, status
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

      if (fillingRows[0].status !== "PENDING") {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "This filling record is already processed",
        });
      }
    }

    // =========================================
    // AUTOMATIC COMMON LID + 5L MATERIALS
    // NORMAL ONLY
    // =========================================

    let stockIssueItems = [...items];

    if (production_type === "NORMAL") {
      // 500ml, 1L, 1.5L bottle IDs
      const [bottleRows] = await connection.query(
        `
        SELECT material_name_id
        FROM material_names
        WHERE TRIM(material_name) IN (?, ?, ?)
        `,
        ["500 ml Bottle", "1 L Bottle", "1.5 L Bottle"],
      );

      const bottleIds = new Set(
        bottleRows.map((row) => Number(row.material_name_id)),
      );

      // 5L bottle ID
      const [fiveLRows] = await connection.query(
        `
        SELECT material_name_id
        FROM material_names
        WHERE TRIM(material_name) = ?
        `,
        ["5 L Bottle"],
      );

      const fiveLitreBottleIds = new Set(
        fiveLRows.map((row) => Number(row.material_name_id)),
      );

      // GET 19L BOTTLE IDs
      const [nineteenLRows] = await connection.query(
        `
      SELECT material_name_id
      FROM material_names
      WHERE TRIM(material_name) = ?
        AND is_active = 1
      `,
        ["19 L Bottle"],
      );

      const nineteenLitreBottleIds = new Set(
        nineteenLRows.map((row) => Number(row.material_name_id)),
      );
      const [fiveLManualRows] = await connection.query(
        `
        SELECT mn.material_name_id
        FROM material_names mn
        JOIN material_size ms
          ON mn.material_size_id = ms.material_size_id
        JOIN material_type mt
          ON ms.material_type_id = mt.material_type_id
        WHERE
          (mt.material_type_name = 'Lid Type' AND ms.size_name = '5L Lid')
          OR
          (mt.material_type_name = 'Handle Type' AND ms.size_name = '5L Handle')
        `,
      );

      const fiveLManualNameIds = new Set(
        fiveLManualRows.map((row) => Number(row.material_name_id)),
      );

      const [nineteenLManualRows] = await connection.query(
        `
        SELECT mn.material_name_id
        FROM material_names mn
        JOIN material_size ms
          ON mn.material_size_id = ms.material_size_id
        JOIN material_type mt
          ON ms.material_type_id = mt.material_type_id
        WHERE mt.material_type_name = 'Lid Type'
          AND ms.size_name = '19L Lid'
        `,
      );

      const nineteenLManualNameIds = new Set(
        nineteenLManualRows.map((row) => Number(row.material_name_id)),
      );

      // Common lid duplicate entries
      const [lidRows] = await connection.query(
        `
          SELECT mn.material_name_id
          FROM material_names mn
          JOIN material_size ms
            ON mn.material_size_id = ms.material_size_id
          JOIN material_type mt
            ON ms.material_type_id = mt.material_type_id
          WHERE TRIM(mn.material_name) = ?
            AND TRIM(mt.material_type_name) = ?
            AND TRIM(ms.size_name) IN (?, ?, ?)
          `,
        ["CBD 27mm Alaska Blue", "Lid Type", "500ml Lid", "1L Lid", "1.5L Lid"],
      );
      const lidNameIds = new Set(
        lidRows.map((row) => Number(row.material_name_id)),
      );

      // Remove manually selected common lids.
      // Remove manually selected 5L lid/handle when 5L bottle is selected.
      const hasFiveLitreBottleForAutoStock = items.some((item) =>
        fiveLitreBottleIds.has(Number(item.material_name_id)),
      );

      stockIssueItems = items.filter((item) => {
        const nameId = Number(item.material_name_id);

        // Common Lid manually selected නම් remove කරන්න
        if (lidNameIds.has(nameId)) return false;

        // 5L Lid / Handle manually selected නම් remove කරන්න
        if (fiveLManualNameIds.has(nameId)) return false;

        // 19L Lid manually selected නම් remove කරන්න
        if (nineteenLManualNameIds.has(nameId)) return false;

        return true;
      });

      let totalBottleQuantity = 0;
      let totalFiveLitreBottleQuantity = 0;
      let totalNineteenLitreBottleQuantity = 0;

      for (const item of items) {
        const materialNameId = Number(item.material_name_id);
        const quantity = Number(item.quantity);

        if (!materialNameId || !Number.isFinite(quantity) || quantity <= 0) {
          await connection.rollback();
          return res.status(400).json({
            success: false,
            message: "Invalid material quantity",
          });
        }

        if (bottleIds.has(materialNameId)) {
          totalBottleQuantity += quantity;
        }

        if (fiveLitreBottleIds.has(materialNameId)) {
          totalFiveLitreBottleQuantity += quantity;
        }

        if (nineteenLitreBottleIds.has(materialNameId)) {
          totalNineteenLitreBottleQuantity += quantity;
        }
      }

      // Common lid for 500ml, 1L, 1.5L
      if (totalBottleQuantity > 0) {
        const commonLidMaterialId = await getAutomaticMaterialId(
          connection,
          "Lid Type",
          "Common",
        );
console.log("COMMON LID ID:", commonLidMaterialId);
        stockIssueItems.push({
          material_id: commonLidMaterialId,
          quantity: totalBottleQuantity,
          isAutomaticMaterial: true,
          automaticMaterialLabel: "CBD 27mm Alaska Blue Lid",
        });
      }

      // 5L lid + 5L handle
      if (totalFiveLitreBottleQuantity > 0) {
        const fiveLitreLidMaterialId = await getAutomaticMaterialId(
          connection,
          "Lid Type",
          "5L Lid",
        );

        const fiveLitreHandleMaterialId = await getAutomaticMaterialId(
          connection,
          "Handle Type",
          "5L Handle",
        );

        stockIssueItems.push(
          {
            material_id: fiveLitreLidMaterialId,
            quantity: totalFiveLitreBottleQuantity,
            isAutomaticMaterial: true,
            automaticMaterialLabel: "5 L Lid",
          },
          {
            material_id: fiveLitreHandleMaterialId,
            quantity: totalFiveLitreBottleQuantity,
            isAutomaticMaterial: true,
            automaticMaterialLabel: "5 L Handle",
          },
        );
      }

      // 19L Lid
      if (totalNineteenLitreBottleQuantity > 0) {
        const nineteenLitreLidMaterialId = await getAutomaticMaterialId(
          connection,
          "Lid Type",
          "19L Lid",
        );

        stockIssueItems.push({
          material_id: nineteenLitreLidMaterialId,
          quantity: totalNineteenLitreBottleQuantity,
          isAutomaticMaterial: true,
          automaticMaterialLabel: "19 L Lid",
        });
      }
    }

    // =========================================
    // CREATE PRODUCTION IN
    // =========================================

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

    // =========================================
    // MATERIAL STOCK ISSUE - FIFO
    // =========================================

    for (const item of stockIssueItems) {
      const isAutomaticMaterial = item.isAutomaticMaterial === true;
      const material_name_id = Number(item.material_name_id);
      const material_id = Number(item.material_id);
      let remainingQty = Number(item.quantity);

      if (
        !Number.isFinite(remainingQty) ||
        remainingQty <= 0 ||
        (!isAutomaticMaterial && !material_name_id) ||
        (isAutomaticMaterial && !material_id)
      ) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "Invalid material quantity",
        });
      }

      let stocks;

      if (isAutomaticMaterial) {
        [stocks] = await connection.query(
          `
          SELECT stock_id, material_id, current_balance
          FROM raw_material_stock
          WHERE material_id = ?
            AND customer_id IS NULL
            AND current_balance > 0
          ORDER BY stock_id ASC
          FOR UPDATE
          `,
          [material_id],
        );
      } else {
        [stocks] = await connection.query(
          `
          SELECT rms.stock_id, rms.material_id, rms.current_balance
          FROM raw_material_stock rms
          JOIN raw_material rm
            ON rms.material_id = rm.material_id
          WHERE rm.material_name_id = ?
            AND rms.current_balance > 0
            AND rms.customer_id IS NULL
          ORDER BY rms.stock_id ASC
          FOR UPDATE
          `,
          [material_name_id],
        );
      }

      const totalStock = stocks.reduce(
        (sum, stock) => sum + Number(stock.current_balance),
        0,
      );

      if (totalStock < remainingQty) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: isAutomaticMaterial
            ? `${item.automaticMaterialLabel} stock insufficient. Available: ${totalStock}, Required: ${remainingQty}`
            : `Not enough stock for material ${material_name_id}. Available: ${totalStock}, Required: ${remainingQty}`,
        });
      }

      for (const stock of stocks) {
        if (remainingQty <= 0) break;

        const issueQty = Math.min(Number(stock.current_balance), remainingQty);

        await connection.query(
          `
          INSERT INTO production_in_detail
          (prod_in_id, material_id, stock_id, quantity)
          VALUES (?, ?, ?, ?)
          `,
          [prod_in_id, stock.material_id, stock.stock_id, issueQty],
        );

        await connection.query(
          `
          UPDATE raw_material_stock
          SET total_issue_qty = total_issue_qty + ?,
              current_balance = current_balance - ?
          WHERE stock_id = ?
          `,
          [issueQty, issueQty, stock.stock_id],
        );

        remainingQty -= issueQty;
      }
    }

    // =========================================
    // UPDATE FILLING STATUS
    // =========================================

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

    // =========================================
    // COMMIT
    // =========================================

    await connection.commit();

    return res.status(201).json({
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

    console.error("createProductionIn ERROR:", error);

    return res.status(500).json({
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
      stock_id,
      quantity

      FROM production_in_detail

      WHERE prod_in_id = ?

      `,
      [id],
    );

    // 4. RETURN RAW MATERIAL STOCK

    for (const item of details) {
      const qty = Number(item.quantity);

      if (!item.stock_id) {
        throw new Error(
          `Stock ID missing for material ${item.material_id}. Cannot safely restore stock.`,
        );
      }

      const [restoreResult] = await connection.query(
        `
    UPDATE raw_material_stock
    SET
      total_issue_qty = total_issue_qty - ?,
      current_balance = current_balance + ?
    WHERE stock_id = ?
      AND material_id = ?
      AND total_issue_qty >= ?
    `,
        [qty, qty, item.stock_id, item.material_id, qty],
      );

      if (restoreResult.affectedRows !== 1) {
        throw new Error(`Cannot restore stock ID ${item.stock_id}`);
      }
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
      additional_lid_qty = 0,
    } = req.body;

    // 1. VALIDATE INPUT
    if (!Array.isArray(items)) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid materials data",
      });
    }

    const extraLids = Number(additional_lid_qty);

    if (!Number.isInteger(extraLids) || extraLids < 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Invalid additional lid quantity",
      });
    }

    // 2. GET PRODUCTION
    const [productionRows] = await connection.query(
      `
      SELECT prod_in_id, production_type
      FROM production_in
      WHERE prod_in_id = ?
        AND is_active = 1
      FOR UPDATE
      `,
      [id],
    );

    if (!productionRows.length) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Production not found",
      });
    }

    if (productionRows[0].production_type !== "NORMAL") {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: "Only NORMAL production can be edited here",
      });
    }

    // 3. GET OLD DETAILS
    const [oldDetails] = await connection.query(
      `
      SELECT material_id, stock_id, quantity
      FROM production_in_detail
      WHERE prod_in_id = ?
      `,
      [id],
    );

    // 4. RESTORE OLD STOCK
    for (const item of oldDetails) {
      const qty = Number(item.quantity);

      if (item.stock_id !== null) {
        // New records: restore exact stock batch
        const [restoreResult] = await connection.query(
          `
          UPDATE raw_material_stock
          SET
            total_issue_qty = total_issue_qty - ?,
            current_balance = current_balance + ?
          WHERE stock_id = ?
            AND material_id = ?
            AND total_issue_qty >= ?
          `,
          [qty, qty, item.stock_id, item.material_id, qty],
        );

        if (restoreResult.affectedRows !== 1) {
          throw new Error(
            `Cannot restore stock ID ${item.stock_id}. Please check stock history.`,
          );
        }
      } else {
        // Legacy records: stock_id was not saved.
        // Restore against available issue quantities for this material.
        const [legacyStocks] = await connection.query(
          `
          SELECT stock_id, total_issue_qty
          FROM raw_material_stock
          WHERE material_id = ?
            AND total_issue_qty > 0
          ORDER BY stock_id ASC
          FOR UPDATE
          `,
          [item.material_id],
        );

        let remainingRestore = qty;

        for (const stock of legacyStocks) {
          if (remainingRestore <= 0) break;

          const restoreQty = Math.min(
            Number(stock.total_issue_qty),
            remainingRestore,
          );

          await connection.query(
            `
            UPDATE raw_material_stock
            SET
              total_issue_qty = total_issue_qty - ?,
              current_balance = current_balance + ?
            WHERE stock_id = ?
              AND total_issue_qty >= ?
            `,
            [restoreQty, restoreQty, stock.stock_id, restoreQty],
          );

          remainingRestore -= restoreQty;
        }

        if (remainingRestore > 0) {
          throw new Error(
            `Cannot fully restore legacy material ${item.material_id}. Please check stock history.`,
          );
        }
      }
    }

    // 5. DELETE OLD DETAILS
    await connection.query(
      `
      DELETE FROM production_in_detail
      WHERE prod_in_id = ?
      `,
      [id],
    );

    // 6. UPDATE HEADER
    await connection.query(
      `
      UPDATE production_in
      SET
        in_date = ?,
        shift_id = ?,
        operator_id = ?,
        remarks = ?,
        product_id = ?,
        target_quantity = ?
      WHERE prod_in_id = ?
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

    // 7. GET BOTTLE MATERIALS
    const [bottleRows] = await connection.query(
      `
      SELECT material_name_id
      FROM material_names
      WHERE TRIM(material_name) IN (?, ?, ?)
        AND is_active = 1
      `,
      ["500 ml Bottle", "1 L Bottle", "1.5 L Bottle"],
    );

    const bottleIds = new Set(
      bottleRows.map((row) => Number(row.material_name_id)),
    );

    // 8. GET OLD LID NAME RECORDS
    const [lidRows] = await connection.query(
      `
  SELECT mn.material_name_id
  FROM material_names mn
  JOIN material_size ms
    ON mn.material_size_id = ms.material_size_id
  JOIN material_type mt
    ON ms.material_type_id = mt.material_type_id
  WHERE TRIM(mn.material_name) = ?
    AND TRIM(mt.material_type_name) = ?
    AND TRIM(ms.size_name) IN (?, ?, ?)
  `,
      ["CBD 27mm Alaska Blue", "Lid Type", "500ml Lid", "1L Lid", "1.5L Lid"],
    );
    const lidIds = new Set(lidRows.map((row) => Number(row.material_name_id)));

    // 9. GET 5L MANUAL LID + HANDLE NAME IDs
    const [fiveLManualRows] = await connection.query(
      `
      SELECT mn.material_name_id
      FROM material_names mn
      JOIN material_size ms
        ON mn.material_size_id = ms.material_size_id
      JOIN material_type mt
        ON ms.material_type_id = mt.material_type_id
      WHERE
        (mt.material_type_name = 'Lid Type' AND ms.size_name = '5L Lid')
        OR
        (mt.material_type_name = 'Handle Type' AND ms.size_name = '5L Handle')
      `,
    );

    const fiveLManualNameIds = new Set(
      fiveLManualRows.map((row) => Number(row.material_name_id)),
    );

    const [nineteenLManualRows] = await connection.query(
      `
      SELECT mn.material_name_id
      FROM material_names mn
      JOIN material_size ms
        ON mn.material_size_id = ms.material_size_id
      JOIN material_type mt
        ON ms.material_type_id = mt.material_type_id
      WHERE mt.material_type_name = 'Lid Type'
        AND ms.size_name = '19L Lid'
      `,
    );

    const nineteenLManualNameIds = new Set(
      nineteenLManualRows.map((row) => Number(row.material_name_id)),
    );

    // 10. GET 5L BOTTLE IDs
    const [fiveLRows] = await connection.query(
      `
  SELECT material_name_id
  FROM material_names
  WHERE TRIM(material_name) = ?
  `,
      ["5 L Bottle"],
    );

    const fiveLitreBottleIds = new Set(
      fiveLRows.map((row) => Number(row.material_name_id)),
    );

    // 11. GET 19L BOTTLE IDs
    const [nineteenLRows] = await connection.query(
      `
    SELECT material_name_id
    FROM material_names
    WHERE TRIM(material_name) = ?
      AND is_active = 1
    `,
      ["19 L Bottle"],
    );

    const nineteenLitreBottleIds = new Set(
      nineteenLRows.map((row) => Number(row.material_name_id)),
    );

    // 11. REMOVE MANUAL LIDS ONLY WHEN AUTOMATIC MATERIALS APPLY
    const hasFiveLitreBottle = items.some((item) =>
      fiveLitreBottleIds.has(Number(item.material_name_id)),
    );

    const stockIssueItems = items.filter((item) => {
      const nameId = Number(item.material_name_id);

      if (lidIds.has(nameId)) return false;
      if (fiveLManualNameIds.has(nameId)) return false;
      if (nineteenLManualNameIds.has(nameId)) return false;

      return true;
    });

    // CALCULATE AUTOMATIC MATERIAL QUANTITIES
    let totalBottleQuantity = 0;
    let totalFiveLitreBottleQuantity = 0;
    let totalNineteenLitreBottleQuantity = 0;

    for (const item of items) {
      const nameId = Number(item.material_name_id);
      const quantity = Number(item.quantity);

      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new Error("Invalid material quantity");
      }

      if (bottleIds.has(nameId)) {
        totalBottleQuantity += quantity;
      }

      if (fiveLitreBottleIds.has(nameId)) {
        totalFiveLitreBottleQuantity += quantity;
      }

      if (nineteenLitreBottleIds.has(nameId)) {
        totalNineteenLitreBottleQuantity += quantity;
      }
    }

    // COMMON LID MATERIAL ID
    const commonLidMaterialId = await getAutomaticMaterialId(
      connection,
      "Lid Type",
      "Common",
    );
    console.log("COMMON LID ID:", commonLidMaterialId);
    // COMMON LID QUANTITY
    const totalLidQuantity = totalBottleQuantity + extraLids;

    // ADD AUTOMATIC COMMON LID
    if (totalLidQuantity > 0) {
      stockIssueItems.push({
        material_id: commonLidMaterialId,
        quantity: totalLidQuantity,
        isAutomaticLid: true,
      });
    }
    // =========================================
    // AUTOMATIC 5L LID + HANDLE STOCK ISSUE
    // =========================================

    const fiveLitreAutomaticMaterials = [];

    if (totalFiveLitreBottleQuantity > 0) {
      const fiveLitreLidMaterialId = await getAutomaticMaterialId(
        connection,
        "Lid Type",
        "5L Lid",
      );
console.log("5L LID ID:", fiveLitreLidMaterialId);
      const fiveLitreHandleMaterialId = await getAutomaticMaterialId(
        connection,
        "Handle Type",
        "5L Handle",
      );
console.log("5L HANDLE ID:", fiveLitreHandleMaterialId);

      fiveLitreAutomaticMaterials.push(
        {
          material_id: fiveLitreLidMaterialId,
          quantity: totalFiveLitreBottleQuantity,
          label: "5 L Lid",
        },
        {
          material_id: fiveLitreHandleMaterialId,
          quantity: totalFiveLitreBottleQuantity,
          label: "5 L Handle",
        },
      );
    }

    // AUTOMATIC 19L LID
    if (totalNineteenLitreBottleQuantity > 0) {
      const nineteenLitreLidMaterialId = await getAutomaticMaterialId(
        connection,
        "Lid Type",
        "19L Lid",
      );

      fiveLitreAutomaticMaterials.push({
        material_id: nineteenLitreLidMaterialId,
        quantity: totalNineteenLitreBottleQuantity,
        label: "19 L Lid",
      });
    }

    for (const material of fiveLitreAutomaticMaterials) {
      if (material.quantity <= 0) continue;

      const [stocks] = await connection.query(
        `
    SELECT stock_id, material_id, current_balance
    FROM raw_material_stock
    WHERE material_id = ?
      AND customer_id IS NULL
      AND current_balance > 0
    ORDER BY stock_id ASC
    FOR UPDATE
    `,
        [material.material_id],
      );

      const totalStock = stocks.reduce(
        (sum, stock) => sum + Number(stock.current_balance),
        0,
      );

      if (totalStock < material.quantity) {
        await connection.rollback();

        return res.status(400).json({
          success: false,
          message: `${material.label} stock insufficient. Available: ${totalStock}, Required: ${material.quantity}`,
        });
      }

      let remainingQty = material.quantity;

      for (const stock of stocks) {
        if (remainingQty <= 0) break;

        const issueQty = Math.min(Number(stock.current_balance), remainingQty);

        await connection.query(
          `
      INSERT INTO production_in_detail
      (prod_in_id, material_id, stock_id, quantity)
      VALUES (?, ?, ?, ?)
      `,
          [id, stock.material_id, stock.stock_id, issueQty],
        );

        await connection.query(
          `
      UPDATE raw_material_stock
      SET
        total_issue_qty = total_issue_qty + ?,
        current_balance = current_balance - ?
      WHERE stock_id = ?
      `,
          [issueQty, issueQty, stock.stock_id],
        );

        remainingQty -= issueQty;
      }
    }

    // 12. ISSUE STOCK USING FIFO
    for (const item of stockIssueItems) {
      const isAutomaticLid = item.isAutomaticLid === true;
      const materialNameId = Number(item.material_name_id);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(quantity) ||
        quantity <= 0 ||
        (!isAutomaticLid && !materialNameId)
      ) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: "Invalid material quantity",
        });
      }

      const [stocks] = isAutomaticLid
        ? await connection.query(
            `
      SELECT stock_id, material_id, current_balance
      FROM raw_material_stock
      WHERE material_id = ?
        AND customer_id IS NULL
        AND current_balance > 0
      ORDER BY stock_id ASC
      FOR UPDATE
      `,
            [commonLidMaterialId],
          )
        : await connection.query(
            `
      SELECT
        rms.stock_id,
        rms.material_id,
        rms.current_balance
      FROM raw_material_stock rms
      JOIN raw_material rm
        ON rms.material_id = rm.material_id
      WHERE rm.material_name_id = ?
        AND rms.customer_id IS NULL
        AND rms.current_balance > 0
      ORDER BY rms.stock_id ASC
      FOR UPDATE
      `,
            [materialNameId],
          );
console.log("COMMON LID STOCKS:", stocks);
      const totalStock = stocks.reduce(
        (sum, stock) => sum + Number(stock.current_balance),
        0,
      );

      if (totalStock < quantity) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: isAutomaticLid
            ? `CBD 27mm Alaska Blue lid stock insufficient. Available: ${totalStock}, Required: ${quantity}`
            : `Not enough stock for material ${materialNameId}. Available: ${totalStock}, Required: ${quantity}`,
        });
      }

      let remainingQty = quantity;

      for (const stock of stocks) {
        if (remainingQty <= 0) break;

        const issueQty = Math.min(Number(stock.current_balance), remainingQty);

        await connection.query(
          `
          INSERT INTO production_in_detail
          (prod_in_id, material_id, stock_id, quantity)
          VALUES (?, ?, ?, ?)
          `,
          [id, stock.material_id, stock.stock_id, issueQty],
        );

        await connection.query(
          `
          UPDATE raw_material_stock
          SET
            total_issue_qty = total_issue_qty + ?,
            current_balance = current_balance - ?
          WHERE stock_id = ?
          `,
          [issueQty, issueQty, stock.stock_id],
        );

        remainingQty -= issueQty;
      }
    }

    // 13. SAVE / REPLACE ADDITIONAL DAMAGED LIDS
    await connection.query(
      `
      INSERT INTO production_lid_damage
        (prod_in_id, material_id, additional_qty, reason)
      VALUES (?, ?, ?, 'Damaged lids')
      ON DUPLICATE KEY UPDATE
        additional_qty = VALUES(additional_qty),
        material_id = VALUES(material_id),
        reason = 'Damaged lids'
      `,
      [id, commonLidMaterialId, extraLids],
    );

    // 14. COMMIT
    await connection.commit();

    return res.status(200).json({
      success: true,
      message: "Production updated successfully",
      prod_in_id: Number(id),
      automatic_lid_qty: totalBottleQuantity,
      additional_lid_qty: extraLids,
      total_lid_issue: totalLidQuantity,
    });
  } catch (error) {
    await connection.rollback();

    console.error("updateProductionIn ERROR:", error);

    return res.status(500).json({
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
