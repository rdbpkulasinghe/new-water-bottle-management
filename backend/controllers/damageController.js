const db = require("../config/db");

// ======================================================
// CREATE DAMAGE
// ======================================================

const createDamage = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      prod_in_id,
      damage_stage,
      damage_reason,
      quantity,
      damage_action,
      remarks,
      material_id,
      customer_id,
      replacement_status,
    } = req.body;

    if (!prod_in_id) throw new Error("Production IN is required");
    if (!damage_stage) throw new Error("Damage stage is required");
    if (!damage_reason) throw new Error("Damage reason is required");

    const action = Number(damage_action);
    const qty = Number(quantity);
    const materialId = Number(material_id);
    const customerId = customer_id ? Number(customer_id) : null;

    if (![1, 2, 3].includes(action)) {
      throw new Error("Invalid damage action");
    }

    if (!Number.isInteger(qty) || qty <= 0) {
      throw new Error("Damage quantity must be greater than 0");
    }

    if (!materialId) throw new Error("Damaged material is required");

    const allowedStatuses = ["Pending", "Done", "Not Done"];

    if (!allowedStatuses.includes(replacement_status)) {
      throw new Error("Invalid replacement status");
    }

    const [production] = await connection.query(
      `SELECT target_quantity
       FROM production_in
       WHERE prod_in_id = ? AND is_active = 1`,
      [prod_in_id],
    );

    if (production.length === 0) {
      throw new Error("Production IN not found");
    }

    const target = Number(production[0].target_quantity);

    const [outResult] = await connection.query(
      `SELECT COALESCE(SUM(out_quantity), 0) AS usedQty
       FROM production_out
       WHERE prod_in_id = ?
       AND product_type = 2
       AND is_active = 1`,
      [prod_in_id],
    );

    const [damageResult] = await connection.query(
      `SELECT COALESCE(SUM(quantity), 0) AS damagedQty
       FROM bottle_damage
       WHERE prod_in_id = ?`,
      [prod_in_id],
    );

    const availableQty =
      target -
      Number(outResult[0].usedQty) -
      Number(damageResult[0].damagedQty);

    if (qty > availableQty) {
      throw new Error(
        `Damage quantity exceeded. Available quantity is ${availableQty}`,
      );
    }

    // LOCK AND CHECK CORRECT OWNER STOCK
    const [materialStock] = await connection.query(
      `SELECT stock_id, current_balance
       FROM raw_material_stock
       WHERE material_id = ?
       AND customer_id <=> ?
       LIMIT 1
       FOR UPDATE`,
      [materialId, customerId],
    );

    if (materialStock.length === 0) {
      throw new Error("Selected material stock not found for this owner");
    }

    if (Number(materialStock[0].current_balance) < qty) {
      throw new Error("Insufficient material stock");
    }

    // DEDUCT DAMAGED MATERIAL
    await connection.query(
      `UPDATE raw_material_stock
       SET current_balance = current_balance - ?,
           total_issue_qty = total_issue_qty + ?
       WHERE stock_id = ?`,
      [qty, qty, materialStock[0].stock_id],
    );

    // INSERT DAMAGE RECORD
    const [result] = await connection.query(
      `INSERT INTO bottle_damage
       (
         prod_in_id,
         damage_stage,
         damage_reason,
         quantity,
         damage_action,
         remarks,
         material_id,
         customer_id,
         replacement_status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        prod_in_id,
        damage_stage,
        damage_reason,
        qty,
        action,
        remarks || null,
        materialId,
        customerId,
        replacement_status || "Pending",
      ],
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Damage recorded and raw material stock deducted successfully",
      damage_id: result.insertId,
    });
  } catch (error) {
    await connection.rollback();

    console.error("createDamage ERROR:", error);

    return res.status(400).json({
      success: false,
      message: error.message,
    });
  } finally {
    connection.release();
  }
};

// ======================================================
// GET DAMAGE BY PRODUCTION IN ID
// ======================================================

const getDamageByProductionIn = async (req, res) => {
  try {
    const { prod_in_id } = req.params;

    const [rows] = await db.query(
      `
      SELECT
        damage_id,
        prod_in_id,
        damage_stage,
        damage_reason,
        quantity,
        damage_action,
        remarks,
        replacement_status,
        created_at
      FROM bottle_damage
      WHERE prod_in_id = ?
      ORDER BY damage_id DESC
      `,
      [prod_in_id],
    );

    res.json(rows);
  } catch (error) {
    console.error("getDamageByProductionIn ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
// ======================================================
// UPDATE DAMAGE REPLACEMENT STATUS
// ======================================================

const updateDamageReplacementStatus = async (req, res) => {
  try {
    const { damage_id } = req.params;
    const { replacement_status } = req.body;

    const allowedStatuses = ["Pending", "Done", "Not Done"];

    if (!allowedStatuses.includes(replacement_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid replacement status",
      });
    }

    const [existing] = await db.query(
      "SELECT damage_id FROM bottle_damage WHERE damage_id = ?",
      [damage_id],
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Damage record not found",
      });
    }

    await db.query(
      `UPDATE bottle_damage
       SET replacement_status = ?
       WHERE damage_id = ?`,
      [replacement_status, damage_id],
    );

    res.json({
      success: true,
      message: "Replacement status updated successfully",
    });
  } catch (error) {
    console.error("updateDamageReplacementStatus ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// ======================================================
// CREATE DISTRIBUTION DAMAGE
// ======================================================


const createDistributionDamage = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      distribution_id,
      product_id,
      stock_id,
      stock_source,
      damage_reason,
      quantity,
      damage_action,
      remarks,
    } = req.body;

    const distributionId = Number(distribution_id);
    const productId = Number(product_id);
    const qty = Number(quantity);
    const action = Number(damage_action);

    if (!Number.isInteger(distributionId) || distributionId <= 0) {
      throw new Error("Invalid distribution");
    }

    if (!Number.isInteger(productId) || productId <= 0) {
      throw new Error("Invalid product");
    }

    if (!damage_reason || !damage_reason.trim()) {
      throw new Error("Damage reason is required");
    }

    if (!Number.isInteger(qty) || qty <= 0) {
      throw new Error("Invalid damage quantity");
    }

    if (![1, 2, 3].includes(action)) {
      throw new Error("Invalid damage action");
    }

    // CHECK ACTIVE DISTRIBUTION
    const [distribution] = await connection.query(
      `SELECT distribution_id
       FROM distribution
       WHERE distribution_id = ?
         AND is_active = 1
       FOR UPDATE`,
      [distributionId]
    );

    if (!distribution.length) {
      throw new Error("Active distribution not found");
    }

    // GET DISTRIBUTION ITEMS
    const [distributionItems] = await connection.query(
      `SELECT
         di.stock_id,
         di.product_id,
         di.customer_id,
         di.filling_id,
         di.batch_number,
         di.quantity
       FROM distribution_items di
       WHERE di.distribution_id = ?
         AND di.product_id = ?
         AND di.is_active = 1
         AND di.stock_id IS NOT NULL
       ORDER BY di.stock_id ASC`,
      [distributionId, productId]
    );

    if (!distributionItems.length) {
      throw new Error("No matching distributed stock found");
    }

    // GROUP BY STOCK TABLE + STOCK ID
    const grouped = new Map();

    for (const item of distributionItems) {
      const isCompany =
        item.customer_id == null &&
        item.filling_id == null;

      const source = isCompany
        ? "main_stock"
        : "finished_goods_stock";

      const key = `${source}:${Number(item.stock_id)}`;

      if (!grouped.has(key)) {
        grouped.set(key, {
          stock_id: Number(item.stock_id),
          stock_source: source,
          product_id: Number(item.product_id),
          customer_id: item.customer_id,
          filling_id: item.filling_id,
          batch_number: item.batch_number,
          distributed_qty: 0,
        });
      }

      grouped.get(key).distributed_qty += Number(item.quantity);
    }

    const allocations = [];

    // LOCK ORIGINAL STOCK ROWS AND CALCULATE AVAILABLE QTY
    for (const item of grouped.values()) {
      const stockTable = item.stock_source;

      const [stockRows] = await connection.query(
        `SELECT
           stock_id,
           product_id,
           batch_number,
           current_balance,
           created_at,
           ${stockTable === "main_stock"
             ? "NULL"
             : "label_material_id"} AS label_material_id
         FROM ${stockTable}
         WHERE stock_id = ?
           AND product_id = ?
         FOR UPDATE`,
        [item.stock_id, productId]
      );

      if (!stockRows.length) {
        throw new Error(
          `Original stock row not found: ${stockTable} / ${item.stock_id}`
        );
      }

      const stock = stockRows[0];

      if (
        String(stock.batch_number) !==
        String(item.batch_number)
      ) {
        throw new Error(
          `Batch mismatch for stock ID ${item.stock_id}`
        );
      }

      // PREVIOUS DAMAGE FOR THIS EXACT STOCK SOURCE
      const [previous] = await connection.query(
        `SELECT COALESCE(SUM(dda.quantity), 0) AS damaged_qty
         FROM distribution_damage_allocations dda
         INNER JOIN bottle_damage bd
           ON bd.damage_id = dda.damage_id
         WHERE bd.distribution_id = ?
           AND bd.product_id = ?
           AND dda.stock_id = ?
           AND dda.stock_source = ?`,
        [
          distributionId,
          productId,
          item.stock_id,
          stockTable,
        ]
      );

      const alreadyDamaged = Number(
        previous[0].damaged_qty || 0
      );

      const availableQty =
        item.distributed_qty - alreadyDamaged;

      if (availableQty <= 0) continue;

      allocations.push({
        ...item,
        stock_created_at: stock.created_at,
        label_material_id: stock.label_material_id,
        available_qty: availableQty,
      });
    }

    // FIFO ORDER
    allocations.sort((a, b) => {
      const dateA = new Date(a.stock_created_at).getTime();
      const dateB = new Date(b.stock_created_at).getTime();

      if (dateA !== dateB) return dateA - dateB;

      return a.stock_id - b.stock_id;
    });

    // SPECIFIC STOCK OR FIFO
    let selectedAllocations = allocations;

    if (stock_id !== null && stock_id !== undefined && stock_id !== "") {
      const selectedStockId = Number(stock_id);

      if (!Number.isInteger(selectedStockId)) {
        throw new Error("Invalid selected batch");
      }

      if (
        !["main_stock", "finished_goods_stock"].includes(stock_source)
      ) {
        throw new Error("Please select a valid batch source");
      }

      selectedAllocations = allocations.filter(
        (item) =>
          item.stock_id === selectedStockId &&
          item.stock_source === stock_source
      );

      if (!selectedAllocations.length) {
        throw new Error("Selected batch is not available");
      }
    }

    // ALLOCATE DAMAGE QTY
    let remainingQty = qty;
    const finalAllocations = [];

    for (const item of selectedAllocations) {
      if (remainingQty <= 0) break;

      const allocateQty = Math.min(
        remainingQty,
        item.available_qty
      );

      if (allocateQty <= 0) continue;

      finalAllocations.push({
        ...item,
        quantity: allocateQty,
      });

      remainingQty -= allocateQty;
    }

    if (remainingQty > 0) {
      throw new Error(
        `Damage quantity exceeds remaining distributed quantity. Remaining shortage: ${remainingQty}`
      );
    }

    // INSERT DAMAGE HEADER
    const [damageResult] = await connection.query(
      `INSERT INTO bottle_damage
       (
         prod_in_id,
         damage_stage,
         damage_reason,
         quantity,
         damage_action,
         remarks,
         prod_out_id,
         distribution_id,
         product_id,
         material_id,
         customer_id
       )
       VALUES (NULL, 'Distribution', ?, ?, ?, ?, NULL, ?, ?, NULL, NULL)`,
      [
        damage_reason.trim(),
        qty,
        action,
        remarks || null,
        distributionId,
        productId,
      ]
    );

    const damageId = damageResult.insertId;

    // SAVE ALLOCATIONS AND PERFORM STOCK ACTION
    for (const item of finalAllocations) {
      const allocatedQty = Number(item.quantity);
      const stockTable = item.stock_source;

      await connection.query(
        `INSERT INTO distribution_damage_allocations
         (damage_id, stock_id, stock_source, batch_number, quantity)
         VALUES (?, ?, ?, ?, ?)`,
        [
          damageId,
          item.stock_id,
          stockTable,
          item.batch_number,
          allocatedQty,
        ]
      );

      // ACTION 1: RETURN TO ORIGINAL STOCK
      if (action === 1) {
        const [update] = await connection.query(
          `UPDATE ${stockTable}
           SET current_balance = current_balance + ?
           WHERE stock_id = ?
             AND product_id = ?`,
          [
            allocatedQty,
            item.stock_id,
            productId,
          ]
        );

        if (update.affectedRows === 0) {
          throw new Error("Unable to restore original stock");
        }
      }

      // ACTION 2: MOVE TO DAMAGE STOCK
      if (action === 2) {
        await connection.query(
          `INSERT INTO damage_stock
           (
             product_id,
             batch_number,
             filling_id,
             label_material_id,
             quantity,
             customer_id,
             damage_id
           )
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            productId,
            item.batch_number,
            item.filling_id,
            item.label_material_id,
            allocatedQty,
            item.customer_id,
            damageId,
          ]
        );
      }

      // ACTION 3: WRITE OFF / DISPOSE
      // No stock addition.
    }

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Distribution damage recorded successfully",
      damage_id: damageId,
      allocations: finalAllocations,
    });

  } catch (error) {
    await connection.rollback();

    console.error("createDistributionDamage ERROR:", error);

    return res.status(400).json({
      success: false,
      message: error.message,
    });

  } finally {
    connection.release();
  }
};

// GET ALL DAMAGE RECORDS
const getAllDamage = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        damage_id,
        prod_in_id,
        damage_stage,
        damage_reason,
        quantity,
        damage_action,
        remarks,
        prod_out_id,
        distribution_id,
        product_id,
        stock_id,
        created_at,
        material_id,
        customer_id,
        replacement_status
      FROM bottle_damage
      ORDER BY damage_id DESC
    `);

    res.json({
      success: true,
      data: rows,
    });
  } catch (error) {
    console.error("getAllDamage ERROR:", error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


module.exports = {
  createDamage,
  createDistributionDamage,
  getDamageByProductionIn,
  updateDamageReplacementStatus,
  getAllDamage,
};
