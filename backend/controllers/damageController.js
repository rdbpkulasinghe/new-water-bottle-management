const db = require("../config/db");

// ======================================================
// CREATE DAMAGE
// ======================================================

const createDamage = async (req, res) => {
  console.log("=================================");
  console.log("🔥 DAMAGE API REQUEST RECEIVED");
  console.log("Request body:", req.body);
  console.log("=================================");

  try {
    const {
      prod_in_id,
      damage_stage,
      damage_reason,
      quantity,
      damage_action,
      remarks,
    } = req.body;

    // VALIDATION
    if (!prod_in_id) {
      return res.status(400).json({
        success: false,
        message: "Production IN is required",
      });
    }

    const [production] = await db.query(
      `
      SELECT target_quantity
      FROM production_in
      WHERE prod_in_id = ?
      AND is_active = 1
      `,
      [prod_in_id],
    );

    if (production.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Production IN not found",
      });
    }

    const target = Number(production[0].target_quantity);

    if (!damage_stage) {
      return res.status(400).json({
        success: false,
        message: "Damage stage is required",
      });
    }

    if (!damage_reason) {
      return res.status(400).json({
        success: false,
        message: "Damage reason is required",
      });
    }

    if (!damage_action) {
      return res.status(400).json({
        success: false,
        message: "Damage action is required",
      });
    }

    const allowedActions = [1, 2, 3];

    if (!allowedActions.includes(damage_action)) {
      return res.status(400).json({
        success: false,
        message: "Invalid damage action",
      });
    }

    if (!quantity || Number(quantity) <= 0) {
      return res.status(400).json({
        success: false,
        message: "Damage quantity must be greater than 0",
      });
    }

    const [outResult] = await db.query(
      `
        SELECT COALESCE(SUM(out_quantity), 0) AS usedQty
        FROM production_out
        WHERE prod_in_id = ?
        AND product_type = 2
        AND is_active = 1
        `,
      [prod_in_id],
    );

    const usedQty = Number(outResult[0].usedQty);

    const [damageResult] = await db.query(
      `
    SELECT COALESCE(SUM(quantity), 0) AS damagedQty
    FROM bottle_damage
    WHERE prod_in_id = ?
    AND damage_action IN (1, 3)
    `,
      [prod_in_id],
    );

    const damagedQty = Number(damageResult[0].damagedQty);

    const availableQty = target - usedQty - damagedQty;

    if (Number(quantity) > availableQty) {
      return res.status(400).json({
        success: false,
        message: `Damage quantity exceeded. Available quantity is ${availableQty}`,
      });
    }

    console.log("Inserting damage into database...");

    const [result] = await db.query(
      `
      INSERT INTO bottle_damage
      (
        prod_in_id,
        damage_stage,
        damage_reason,
        quantity,
        damage_action,
        remarks
      )
      VALUES (?, ?, ?, ?, ?, ?)
      `,
      [
        prod_in_id,
        damage_stage,
        damage_reason,
        Number(quantity),
        Number(damage_action),
        remarks || null,
      ],
    );

    console.log("✅ Damage inserted. ID:", result.insertId);

    return res.status(201).json({
      success: true,
      message: "Damage recorded successfully",
      damage_id: result.insertId,
    });
  } catch (error) {
    console.error("❌ createDamage ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to record damage",
      error: error.message,
    });
  }
};

module.exports = {
  createDamage,
};
