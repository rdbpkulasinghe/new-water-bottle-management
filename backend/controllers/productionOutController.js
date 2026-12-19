const db = require("../config/db");
const updateProductionStatus = require("./utils/updateProductionStatus");
const ExcelJS = require("exceljs");

const is19LBottle = (size) => {
  if (!size) return false;

  const value = String(size).trim().toLowerCase().replace(/\s+/g, "");

  return value === "19l" || value === "19liter" || value === "19litre";
};
// ======================================================
// GET ALL PRODUCTION OUT
// ======================================================

const getProductionOut = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        po.prod_out_id,
        po.prod_in_id,

        po.production_type,
        po.filling_id,

        po.product_id,
        p.product_name,
        p.size,

        po.product_type,
        po.out_quantity,
        po.used_label_quantity,
        po.out_date,
        po.remarks,
        po.label_material_id,
        po.customer_id,
        po.created_at,

        pi.target_quantity,
              (
        SELECT COALESCE(SUM(quantity), 0)
        FROM bottle_damage
        WHERE prod_in_id = po.prod_in_id
        AND replacement_status = 'Not Done'
      ) AS damage_quantity,

        CASE
          WHEN po.product_type = 1 THEN 'Label'
          WHEN po.product_type = 2 THEN 'Bottle'
        END AS product_type_name,

        CASE
          WHEN po.production_type = 'NORMAL' THEN 'Normal'
          WHEN po.production_type = 'FILLING' THEN 'Filling'
        END AS production_type_name,

        (
          SELECT COALESCE(SUM(out_quantity), 0)
          FROM production_out
          WHERE prod_in_id = po.prod_in_id
          AND product_type = po.product_type
          AND is_active = 1
        ) AS used_quantity,

        CASE
          WHEN po.product_type = 1 THEN
            (
              (
                SELECT COALESCE(SUM(out_quantity), 0)
                FROM production_out
                WHERE prod_in_id = po.prod_in_id
                AND product_type = 2
                AND is_active = 1
              )
              -
              (
                SELECT COALESCE(SUM(out_quantity), 0)
                FROM production_out
                WHERE prod_in_id = po.prod_in_id
                AND product_type = 1
                AND is_active = 1
              )
            )

          WHEN po.product_type = 2 THEN
            (
              pi.target_quantity
              -
              (
                SELECT COALESCE(SUM(out_quantity), 0)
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

      LEFT JOIN products p
        ON po.product_id = p.product_id

      WHERE po.is_active = 1

      ORDER BY po.prod_out_id DESC
    `);

    res.json(rows);
  } catch (error) {
    console.log("getProductionOut ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ======================================================
// CREATE PRODUCTION OUT
// ======================================================

const createProductionOut = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      prod_in_id,
      product_type,
      out_quantity,
      used_label_quantity,
      out_date,
      remarks,
      label_material_id,
      customer_id,
    } = req.body;

    // ==================================================
    // BASIC VALIDATION
    // ==================================================

    if (!prod_in_id) {
      throw new Error("Production IN is required");
    }

    if (!product_type) {
      throw new Error("Product type is required");
    }

    if (!out_quantity || Number(out_quantity) <= 0) {
      throw new Error("Out quantity must be greater than 0");
    }

    // ==================================================
    // GET PRODUCTION IN
    // ==================================================

    const [production] = await connection.query(
      `
     SELECT 
    pi.product_id,
    pi.target_quantity,
    pi.production_type,
    pi.filling_id,
    pi.batch_number,
    p.size
    FROM production_in pi
    LEFT JOIN products p ON pi.product_id = p.product_id
    WHERE pi.prod_in_id = ? AND pi.is_active = 1
      `,
      [prod_in_id],
    );

    if (production.length === 0) {
      throw new Error("Production IN not found");
    }

    const productionData = production[0];

    const product_id = productionData.product_id;
    const target = Number(productionData.target_quantity);
    const production_type = productionData.production_type;
    const filling_id = productionData.filling_id;
    const size = productionData.size;
    const batch_number = productionData.batch_number;

    const is19L = is19LBottle(size);

    if (is19L && Number(product_type) === 1) {
      const usedQty =
        used_label_quantity === "" ||
        used_label_quantity === null ||
        used_label_quantity === undefined
          ? 0
          : Number(used_label_quantity);

      if (Number.isNaN(usedQty) || usedQty < 0) {
        throw new Error("Used Label Quantity cannot be negative");
      }

      if (usedQty > Number(out_quantity)) {
        throw new Error(
          "Used Label Quantity cannot be greater than Out Quantity",
        );
      }
    }

    // ==================================================
    // PRODUCTION TYPE VALIDATION
    // ==================================================

    if (!["NORMAL", "FILLING"].includes(production_type)) {
      throw new Error("Invalid production type in Production IN");
    }

    // ==================================================
    // FILLING VALIDATION
    // ==================================================

    if (production_type === "FILLING" && !filling_id) {
      throw new Error("Filling ID not found for this production");
    }

    // ==================================================
    // LABEL VALIDATION
    // ==================================================

    if (Number(product_type) === 1 && !label_material_id) {
      throw new Error("Label material is required");
    }

    // ==================================================
    // CHECK USED QUANTITY
    // ==================================================

    const [used] = await connection.query(
      `
  SELECT
    COALESCE(SUM(out_quantity), 0) AS usedQty
  FROM production_out
  WHERE prod_in_id = ?
  AND product_type = ?
  AND is_active = 1
  `,
      [prod_in_id, product_type],
    );

    const usedQty = Number(used[0].usedQty);

    // ==================================================
    // CHECK DAMAGE QUANTITY
    // ==================================================

    let notReplacedDamageQty = 0;

    if ([1, 2].includes(Number(product_type))) {
      const [damage] = await connection.query(
        `
    SELECT
      COALESCE(SUM(quantity), 0) AS damageQty
    FROM bottle_damage
    WHERE prod_in_id = ?
    AND replacement_status = 'Not Done'
    `,
        [prod_in_id],
      );

      notReplacedDamageQty = Number(damage[0].damageQty);
    }

    // ==================================================
    // CHECK PRODUCTION OUT LIMIT WITH DAMAGE
    // ==================================================

    const allowedTarget = target - notReplacedDamageQty;

    if (allowedTarget < 0) {
      throw new Error("Damage quantity exceeds Production IN target");
    }

    if (usedQty + Number(out_quantity) > allowedTarget) {
      throw new Error(
        `Quantity exceeded. Remaining production quantity is ${
          allowedTarget - usedQty
        }. Not replaced damage: ${notReplacedDamageQty}`,
      );
    }

    // ==================================================
    // INSERT PRODUCTION OUT
    // ==================================================
    await connection.query(
      `
  INSERT INTO production_out
  (
    prod_in_id,
    batch_number,
    production_type,
    filling_id,
    product_id,
    product_type,
    out_quantity,
    used_label_quantity,
    out_date,
    remarks,
    label_material_id,
    customer_id,
    is_active
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `,
      [
        prod_in_id,
        batch_number,
        production_type,
        filling_id || null,
        product_id,
        product_type,
        out_quantity,
        is19L && Number(product_type) === 1
          ? Number(used_label_quantity || 0)
          : 0,

        out_date,
        remarks,
        label_material_id || null,
        customer_id || null,
      ],
    );
    // ==================================================
    // LABEL STOCK PROCESS
    // ==================================================

    if (Number(product_type) === 1) {
      // ================================================
      // GET LABEL RAW MATERIAL STOCK
      // ================================================

      const [stock] = await connection.query(
        `
      SELECT
        rms.stock_id,
        rms.current_balance
      FROM raw_material_stock rms
      INNER JOIN raw_material rm
        ON rms.material_id = rm.material_id
      WHERE rm.material_name_id = ?
      AND (
        (? IS NULL AND rms.customer_id IS NULL)
        OR rms.customer_id = ?
      )
      ORDER BY rms.stock_id ASC
      `,
        [label_material_id, customer_id || null, customer_id || null],
      );

      // ================================================
      // IMPORTANT QUANTITY
      // ================================================

      let qty = is19L ? Number(used_label_quantity || 0) : Number(out_quantity);

      // ================================================
      // FIFO DEDUCTION
      // ================================================

      for (const row of stock) {
        if (qty <= 0) {
          break;
        }

        const deduct = Math.min(qty, Number(row.current_balance));

        await connection.query(
          `
      UPDATE raw_material_stock
      SET
        current_balance = current_balance - ?,
        total_issue_qty = total_issue_qty + ?
      WHERE stock_id = ?
      `,
          [deduct, deduct, row.stock_id],
        );

        qty -= deduct;
      }

      // ================================================
      // STOCK CHECK
      // ================================================

      if (qty > 0) {
        if (is19L) {
          console.log(
            `19L label stock insufficient. Remaining not deducted: ${qty}`,
          );
        } else {
          throw new Error("Not enough label raw material stock");
        }
      }

      const [fg] = await connection.query(
        `
        SELECT
          stock_id,
          out_quantity,
          current_balance
        FROM finished_goods_stock
        WHERE product_id = ?
        AND batch_number <=> ?
        AND filling_id <=> ?
        AND label_material_id = ?
        AND customer_id <=> ?
        LIMIT 1
        `,
        [
          product_id,
          batch_number,
          filling_id || null,
          label_material_id,
          customer_id || null,
        ],
      );

      if (fg.length === 0) {
        await connection.query(
          `
          INSERT INTO finished_goods_stock
          (
            product_id,
            batch_number,
            filling_id,
            label_material_id,
            customer_id,
            out_quantity,
            current_balance
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)
          `,
          [
            product_id,
            batch_number,
            filling_id || null,
            label_material_id,
            customer_id || null,
            Number(out_quantity),
            Number(out_quantity),
          ],
        );
      } else {
        await connection.query(
          `
          UPDATE finished_goods_stock
          SET
            out_quantity = out_quantity + ?,
            current_balance = current_balance + ?
          WHERE stock_id = ?
          `,
          [Number(out_quantity), Number(out_quantity), fg[0].stock_id],
        );
      }

      console.log("MAIN STOCK BLOCK REACHED", {
        product_id,
        batch_number,
        out_quantity,
      });

      // ================================================
      // COMPANY MAIN STOCK - BATCH WISE
      // ================================================

      if (!batch_number) {
        throw new Error("Batch number is required for Main Stock");
      }

      const mainQty = Number(out_quantity);

      const [mainStock] = await connection.query(
        `
        SELECT stock_id
        FROM main_stock
        WHERE product_id = ?
        AND batch_number = ?
        LIMIT 1
        `,
        [product_id, batch_number],
      );

      console.log("MAIN STOCK CHECK", mainStock);

      if (mainStock.length === 0) {
        await connection.query(
          `
          INSERT INTO main_stock
          (
            product_id,
            batch_number,
            quantity_in,
            quantity_out,
            current_balance
          )
          VALUES (?, ?, ?, ?, ?)
          `,
          [product_id, batch_number, mainQty, mainQty, mainQty],
        );

        console.log("MAIN STOCK INSERT SUCCESS");
      } else {
        await connection.query(
          `
          UPDATE main_stock
          SET
            quantity_in = quantity_in + ?,
            quantity_out = quantity_out + ?,
            current_balance = current_balance + ?
          WHERE stock_id = ?
          `,
          [mainQty, mainQty, mainQty, mainStock[0].stock_id],
        );
      }
    } // END LABEL STOCK PROCESS

    // ==================================================
    // COMMIT
    // ==================================================

    await connection.commit();

    // ==================================================
    // UPDATE PRODUCTION STATUS
    // ==================================================

    await updateProductionStatus(prod_in_id);

    // ==================================================
    // RESPONSE
    // ==================================================

    res.status(201).json({
      success: true,

      message:
        production_type === "FILLING"
          ? "Filling Production Out created successfully"
          : "Production Out created successfully",

      prod_in_id,
      production_type,
      filling_id: filling_id || null,
    });
  } catch (error) {
    await connection.rollback();

    console.log("createProductionOut ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection.release();
  }
};

// ======================================================
// UPDATE PRODUCTION OUT
// ======================================================

const updateProductionOut = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const {
      prod_in_id,
      product_type,
      out_quantity,
      used_label_quantity,
      out_date,
      remarks,
      label_material_id,
      customer_id,
    } = req.body;

    // ==================================================
    // GET OLD RECORD
    // ==================================================

    const [oldRows] = await connection.query(
      `
      SELECT *
      FROM production_out
      WHERE prod_out_id = ?
      AND is_active = 1
      `,
      [id],
    );

    if (oldRows.length === 0) {
      throw new Error("Production out record not found");
    }

    const old = oldRows[0];

    // ==================================================
    // GET NEW PRODUCTION
    // ==================================================

    const [prod] = await connection.query(
      `
      SELECT
        pi.product_id,
        pi.target_quantity,
        pi.production_type,
        pi.filling_id,
        pi.batch_number,
        p.size
      FROM production_in pi
      LEFT JOIN products p
        ON pi.product_id = p.product_id
      WHERE pi.prod_in_id = ?
      AND pi.is_active = 1
      `,
      [prod_in_id],
    );

    if (prod.length === 0) {
      throw new Error("Production IN not found");
    }

    const newProduction = prod[0];

    const product_id = newProduction.product_id;
    const target = Number(newProduction.target_quantity);
    const production_type = newProduction.production_type;
    const filling_id = newProduction.filling_id;
    const batch_number = newProduction.batch_number;
    const size = newProduction.size;

    const is19L = is19LBottle(size);

    // ==================================================
    // FILLING VALIDATION
    // ==================================================

    if (production_type === "FILLING" && !filling_id) {
      throw new Error("Filling ID not found for this production");
    }

    // ==================================================
    // LABEL VALIDATION
    // ==================================================

    if (Number(product_type) === 1 && !label_material_id) {
      throw new Error("Label material is required");
    }

    // ==================================================
    // 19L USED LABEL VALIDATION
    // ==================================================

    const newUsedLabelQty =
      is19L && Number(product_type) === 1
        ? Number(used_label_quantity || 0)
        : 0;

    if (is19L && Number(product_type) === 1) {
      if (Number.isNaN(newUsedLabelQty) || newUsedLabelQty < 0) {
        throw new Error("Used Label Quantity cannot be negative");
      }

      if (newUsedLabelQty > Number(out_quantity)) {
        throw new Error(
          "Used Label Quantity cannot be greater than Out Quantity",
        );
      }
    }

    // ==================================================
    // CHECK QUANTITY
    // ==================================================

    const [used] = await connection.query(
      `
      SELECT
        COALESCE(SUM(out_quantity), 0) AS usedQty
      FROM production_out
      WHERE prod_in_id = ?
      AND product_type = ?
      AND prod_out_id != ?
      AND is_active = 1
      `,
      [prod_in_id, product_type, id],
    );

    const usedQty = Number(used[0].usedQty);

    if (usedQty + Number(out_quantity) > target) {
      throw new Error(`Quantity exceeded. Remaining ${target - usedQty}`);
    }

    // ==================================================
    // RESTORE OLD RAW MATERIAL LABEL STOCK
    // ==================================================

    if (Number(old.product_type) === 1 && old.label_material_id) {
      const oldIs19L = is19LBottle(old.size || size);

      const oldLabelQty = oldIs19L
        ? Number(old.used_label_quantity || 0)
        : Number(old.out_quantity || 0);

      if (oldLabelQty > 0) {
        /*
         * Return the old used labels to raw material stock.
         *
         * We add them back to the first matching stock row.
         */
        const [oldStock] = await connection.query(
          `
          SELECT
            rms.stock_id
          FROM raw_material_stock rms
          INNER JOIN raw_material rm
            ON rms.material_id = rm.material_id
          WHERE rm.material_name_id = ?
          AND (
            (? IS NULL AND rms.customer_id IS NULL)
            OR rms.customer_id = ?
          )
          ORDER BY rms.stock_id ASC
          LIMIT 1
          `,
          [
            old.label_material_id,
            old.customer_id || null,
            old.customer_id || null,
          ],
        );

        if (oldStock.length > 0) {
          await connection.query(
            `
            UPDATE raw_material_stock
            SET
              current_balance = current_balance + ?,
              total_issue_qty =
                GREATEST(total_issue_qty - ?, 0)
            WHERE stock_id = ?
            `,
            [oldLabelQty, oldLabelQty, oldStock[0].stock_id],
          );
        }
      }
    }

    // ==================================================
    // REMOVE OLD FG STOCK
    // ==================================================

    if (Number(old.product_type) === 1) {
      await connection.query(
        `
        UPDATE finished_goods_stock
        SET
          out_quantity = out_quantity - ?,
          current_balance = current_balance - ?
        WHERE product_id = ?
        AND (
          (? IS NULL AND filling_id IS NULL)
          OR filling_id = ?
        )
        AND label_material_id = ?
        AND (
          (? IS NULL AND customer_id IS NULL)
          OR customer_id = ?
        )
        `,
        [
          old.out_quantity,
          old.out_quantity,
          old.product_id,
          old.filling_id || null,
          old.filling_id || null,
          old.label_material_id,
          old.customer_id || null,
          old.customer_id || null,
        ],
      );
    }

    // ==================================================
    // DEDUCT NEW RAW MATERIAL LABEL STOCK
    // ==================================================

    if (Number(product_type) === 1) {
      const qtyToDeduct = is19L ? newUsedLabelQty : Number(out_quantity);

      let qty = qtyToDeduct;

      if (qty > 0) {
        const [stock] = await connection.query(
          `
          SELECT
            rms.stock_id,
            rms.current_balance
          FROM raw_material_stock rms
          INNER JOIN raw_material rm
            ON rms.material_id = rm.material_id
          WHERE rm.material_name_id = ?
          AND (
            (? IS NULL AND rms.customer_id IS NULL)
            OR rms.customer_id = ?
          )
          AND rms.current_balance > 0
          ORDER BY rms.stock_id ASC
          `,
          [label_material_id, customer_id || null, customer_id || null],
        );

        for (const row of stock) {
          if (qty <= 0) break;

          const deduct = Math.min(qty, Number(row.current_balance));

          await connection.query(
            `
            UPDATE raw_material_stock
            SET
              current_balance = current_balance - ?,
              total_issue_qty = total_issue_qty + ?
            WHERE stock_id = ?
            `,
            [deduct, deduct, row.stock_id],
          );

          qty -= deduct;
        }

        if (qty > 0) {
          if (is19L) {
            console.log(
              `19L label stock insufficient. Remaining not deducted: ${qty}`,
            );
          } else {
            throw new Error("Not enough label raw material stock");
          }
        }
      }
    }

    // ==================================================
    // UPDATE PRODUCTION OUT
    // ==================================================

    await connection.query(
      `
      UPDATE production_out
      SET
        prod_in_id = ?,
        production_type = ?,
        batch_number = ?,
        filling_id = ?,
        product_id = ?,
        product_type = ?,
        out_quantity = ?,
        used_label_quantity = ?,
        out_date = ?,
        remarks = ?,
        label_material_id = ?,
        customer_id = ?
      WHERE prod_out_id = ?
      `,
      [
        prod_in_id,
        batch_number,
        production_type,
        filling_id || null,
        product_id,
        product_type,
        out_quantity,
        newUsedLabelQty,
        out_date,
        remarks,
        label_material_id || null,
        customer_id || null,
        id,
      ],
    );

    // ==================================================
    // ADD NEW FG STOCK
    // ONLY LABEL OUTPUT
    // ==================================================

    if (Number(product_type) === 1) {
      const [stock] = await connection.query(
        `
        SELECT
          stock_id
        FROM finished_goods_stock
        WHERE product_id = ?
        AND (
          (? IS NULL AND filling_id IS NULL)
          OR filling_id = ?
        )
        AND label_material_id = ?
        AND (
          (? IS NULL AND customer_id IS NULL)
          OR customer_id = ?
        )
        LIMIT 1
        `,
        [
          product_id,
          filling_id || null,
          filling_id || null,
          label_material_id,
          customer_id || null,
          customer_id || null,
        ],
      );

      if (stock.length === 0) {
        await connection.query(
          `
          INSERT INTO finished_goods_stock
          (
            product_id,
            filling_id,
            label_material_id,
            customer_id,
            out_quantity,
            current_balance
          )
          VALUES (?, ?, ?, ?, ?, ?)
          `,
          [
            product_id,
            filling_id || null,
            label_material_id,
            customer_id || null,
            out_quantity,
            out_quantity,
          ],
        );
      } else {
        await connection.query(
          `
          UPDATE finished_goods_stock
          SET
            out_quantity = out_quantity + ?,
            current_balance = current_balance + ?
          WHERE stock_id = ?
          `,
          [out_quantity, out_quantity, stock[0].stock_id],
        );
      }
    }

    // ==================================================
    // COMMIT
    // ==================================================

    await connection.commit();

    await updateProductionStatus(prod_in_id);

    res.json({
      success: true,
      message: "Production Out updated successfully",
      production_type,
      filling_id: filling_id || null,
    });
  } catch (error) {
    await connection.rollback();

    console.log("updateProductionOut ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection.release();
  }
};

// ======================================================
// DELETE PRODUCTION OUT
// ======================================================

const deleteProductionOut = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    // GET CURRENT PRODUCTION OUT RECORD + PRODUCT SIZE
    const [rows] = await connection.query(
      `
      SELECT
        po.*,
        p.size
      FROM production_out po
      LEFT JOIN products p
        ON po.product_id = p.product_id
      WHERE po.prod_out_id = ?
      AND po.is_active = 1
      `,
      [id],
    );

    if (rows.length === 0) {
      throw new Error("Production out not found");
    }

    const current = rows[0];

    // ==========================================
    // RESTORE RAW MATERIAL LABEL STOCK
    // ==========================================
    if (Number(current.product_type) === 1 && current.label_material_id) {
      const is19L = is19LBottle(current.size);

      // 19L -> restore used_label_quantity
      // Other labels -> restore out_quantity
      const labelQty = is19L
        ? Number(current.used_label_quantity || 0)
        : Number(current.out_quantity || 0);

      console.log("DELETE LABEL STOCK RESTORE:", {
        product_type: current.product_type,
        size: current.size,
        is19L,
        label_material_id: current.label_material_id,
        used_label_quantity: current.used_label_quantity,
        out_quantity: current.out_quantity,
        restore_quantity: labelQty,
      });

      if (labelQty > 0) {
        const [stock] = await connection.query(
          `
          SELECT
            rms.stock_id
          FROM raw_material_stock rms
          INNER JOIN raw_material rm
            ON rms.material_id = rm.material_id
          WHERE rm.material_name_id = ?
          AND (
            (? IS NULL AND rms.customer_id IS NULL)
            OR rms.customer_id = ?
          )
          ORDER BY rms.stock_id ASC
          LIMIT 1
          `,
          [
            current.label_material_id,
            current.customer_id || null,
            current.customer_id || null,
          ],
        );

        if (stock.length === 0) {
          throw new Error("Label raw material stock record not found");
        }

        // ADD LABELS BACK TO STOCK
        await connection.query(
          `
          UPDATE raw_material_stock
          SET
            current_balance = current_balance + ?,
            total_issue_qty =
              GREATEST(total_issue_qty - ?, 0)
          WHERE stock_id = ?
          `,
          [labelQty, labelQty, stock[0].stock_id],
        );

        console.log(`Restored ${labelQty} labels to raw material stock`);
      }
    }

    // ==========================================
    // REMOVE FINISHED GOODS STOCK
    // ==========================================
    if (Number(current.product_type) === 1) {
      await connection.query(
        `
        UPDATE finished_goods_stock
        SET
          out_quantity = out_quantity - ?,
          current_balance = current_balance - ?
        WHERE product_id = ?
        AND (
          (? IS NULL AND filling_id IS NULL)
          OR filling_id = ?
        )
        AND label_material_id = ?
        AND (
          (? IS NULL AND customer_id IS NULL)
          OR customer_id = ?
        )
        `,
        [
          current.out_quantity,
          current.out_quantity,
          current.product_id,

          current.filling_id || null,
          current.filling_id || null,

          current.label_material_id,

          current.customer_id || null,
          current.customer_id || null,
        ],
      );
    }

    // ==========================================
    // SOFT DELETE PRODUCTION OUT
    // ==========================================
    await connection.query(
      `
      UPDATE production_out
      SET is_active = 0
      WHERE prod_out_id = ?
      `,
      [id],
    );

    await connection.commit();

    // UPDATE PRODUCTION STATUS
    await updateProductionStatus(current.prod_in_id);

    res.json({
      success: true,
      message: "Production Out deleted successfully",
    });
  } catch (error) {
    await connection.rollback();

    console.log("deleteProductionOut ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection.release();
  }
};

// ======================================================
// EXPORT MONTHLY PRODUCTION OUT
// ======================================================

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

        po.production_type,
        po.filling_id,

        po.product_id,

        p.product_name,
        p.size,

        po.product_type,
        po.out_quantity,
        po.out_date,
        po.remarks,

        pi.target_quantity,
        pi.in_date,

        (
          SELECT
            COALESCE(
              SUM(out_quantity),
              0
            )

          FROM production_out

          WHERE prod_in_id =
            po.prod_in_id

          AND product_type =
            po.product_type

          AND is_active = 1

        ) AS used_quantity,

        CASE

          WHEN po.product_type = 1 THEN

            (
              (
                SELECT
                  COALESCE(
                    SUM(out_quantity),
                    0
                  )

                FROM production_out

                WHERE prod_in_id =
                  po.prod_in_id

                AND product_type = 2

                AND is_active = 1
              )

              -

              (
                SELECT
                  COALESCE(
                    SUM(out_quantity),
                    0
                  )

                FROM production_out

                WHERE prod_in_id =
                  po.prod_in_id

                AND product_type = 1

                AND is_active = 1
              )
            )

                WHEN po.product_type = 2 THEN
            (
              pi.target_quantity
              -
              (
                SELECT COALESCE(SUM(out_quantity), 0)
                FROM production_out
                WHERE prod_in_id = po.prod_in_id
                AND product_type = 2
                AND is_active = 1
              )
              -
              (
                SELECT COALESCE(SUM(quantity), 0)
                FROM bottle_damage
                WHERE prod_in_id = po.prod_in_id
                AND replacement_status = 'Not Done'
              )
            )

          ELSE 0

        END AS remaining_quantity

      FROM production_out po

      LEFT JOIN production_in pi
        ON po.prod_in_id =
          pi.prod_in_id

      LEFT JOIN products p
        ON po.product_id =
          p.product_id

      WHERE po.is_active = 1

      AND DATE_FORMAT(
        po.out_date,
        '%Y-%m'
      ) = ?

      ORDER BY
        po.out_date DESC
      `,
      [month],
    );

    // ==================================================
    // CREATE EXCEL
    // ==================================================

    const workbook = new ExcelJS.Workbook();

    const worksheet = workbook.addWorksheet("Production Out Report");

    worksheet.columns = [
      {
        header: "Production Out ID",
        key: "prod_out_id",
        width: 20,
      },

      {
        header: "Production In ID",
        key: "prod_in_id",
        width: 20,
      },

      {
        header: "Production Type",
        key: "production_type",
        width: 20,
      },

      {
        header: "Filling ID",
        key: "filling_id",
        width: 15,
      },

      {
        header: "Product ID",
        key: "product_id",
        width: 15,
      },

      {
        header: "Product Name",
        key: "product_name",
        width: 25,
      },

      {
        header: "Size",
        key: "size",
        width: 15,
      },

      {
        header: "Product Type",
        key: "product_type",
        width: 20,
      },

      {
        header: "Out Quantity",
        key: "out_quantity",
        width: 20,
      },

      {
        header: "Used Quantity",
        key: "used_quantity",
        width: 20,
      },

      {
        header: "Remaining Quantity",
        key: "remaining_quantity",
        width: 22,
      },

      {
        header: "Target Quantity",
        key: "target_quantity",
        width: 20,
      },

      {
        header: "Out Date",
        key: "out_date",
        width: 20,
      },

      {
        header: "Remarks",
        key: "remarks",
        width: 30,
      },
    ];

    // ==================================================
    // ADD ROWS
    // ==================================================

    rows.forEach((row) => {
      worksheet.addRow({
        prod_out_id: row.prod_out_id,

        prod_in_id: row.prod_in_id,

        production_type:
          row.production_type === "FILLING" ? "Filling" : "Normal",

        filling_id: row.filling_id || "",

        product_id: row.product_id,

        product_name: row.product_name,

        size: row.size,

        product_type: row.product_type === 1 ? "Label" : "Bottle",

        out_quantity: row.out_quantity,

        used_quantity: row.used_quantity,

        remaining_quantity: row.remaining_quantity,

        target_quantity: row.target_quantity,

        out_date: row.out_date
          ? new Date(row.out_date).toISOString().split("T")[0]
          : "",

        remarks: row.remarks,
      });
    });

    // ==================================================
    // HEADER STYLE
    // ==================================================

    worksheet.getRow(1).font = {
      bold: true,
    };

    // ==================================================
    // RESPONSE
    // ==================================================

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
    console.log("exportMonthlyProductionOut ERROR:", error);

    res.status(500).json({
      success: false,
      message: "Failed to export report",
      error: error.message,
    });
  }
};

// ======================================================
// EXPORTS
// ======================================================

module.exports = {
  getProductionOut,
  createProductionOut,
  updateProductionOut,
  deleteProductionOut,
  exportMonthlyProductionOut,
};
