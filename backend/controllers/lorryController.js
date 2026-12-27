const db = require("../config/db");
const { createInvoice } = require("../services/invoiceService");

const createLorry = async (req, res) => {
  try {
    const { lorry_number, lorry_name, driver_name, driver_phone } = req.body;

    if (!lorry_number) {
      return res.status(400).json({
        message: "Lorry number is required",
      });
    }

    const [existing] = await db.query(
      "SELECT lorry_id FROM lorry WHERE lorry_number = ?",
      [lorry_number],
    );

    if (existing.length > 0) {
      return res.status(400).json({
        message: "Lorry number already exists",
      });
    }

    const [result] = await db.query(
      `INSERT INTO lorry
       (lorry_number, lorry_name, driver_name, driver_phone)
       VALUES (?, ?, ?, ?)`,
      [
        lorry_number,
        lorry_name || null,
        driver_name || null,
        driver_phone || null,
      ],
    );

    return res.status(201).json({
      message: "Lorry created successfully",
      lorry_id: result.insertId,
    });
  } catch (error) {
    console.error("Create Lorry Error:", error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Get All Lorries
const getLorries = async (req, res) => {
  try {
    const [lorries] = await db.query(
      `SELECT *
       FROM lorry
       ORDER BY lorry_id DESC`,
    );

    return res.status(200).json(lorries);
  } catch (error) {
    console.error("Get Lorries Error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Update Lorry
const updateLorry = async (req, res) => {
  try {
    const { id } = req.params;
    const { lorry_number, lorry_name, driver_name, driver_phone } = req.body;

    if (!lorry_number) {
      return res.status(400).json({
        message: "Lorry number is required",
      });
    }

    const [existing] = await db.query(
      "SELECT lorry_id FROM lorry WHERE lorry_number = ? AND lorry_id != ?",
      [lorry_number, id],
    );

    if (existing.length > 0) {
      return res.status(400).json({
        message: "Lorry number already exists",
      });
    }

    const [result] = await db.query(
      `UPDATE lorry
       SET lorry_number = ?,
           lorry_name = ?,
           driver_name = ?,
           driver_phone = ?
       WHERE lorry_id = ?`,
      [
        lorry_number,
        lorry_name || null,
        driver_name || null,
        driver_phone || null,
        id,
      ],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Lorry not found",
      });
    }

    res.status(200).json({
      message: "Lorry updated successfully",
    });
  } catch (error) {
    console.error("Update Lorry Error:", error);
    res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Get Available Stock for Lorry Loading
const getAvailableLoadingStock = async (req, res) => {
  try {
    const { owner_type } = req.query;

    if (!["COMPANY", "CUSTOMER", "FILLING"].includes(owner_type)) {
      return res.status(400).json({
        message: "Invalid owner type",
      });
    }

    let query = "";

    if (owner_type === "COMPANY") {
      query = `
        SELECT
        ms.stock_id AS source_stock_id,
        ms.product_id,
        p.product_name,
        p.size,
        ms.batch_number,
        ms.current_balance
        FROM main_stock ms
        JOIN products p ON p.product_id = ms.product_id
        WHERE ms.current_balance > 0
        ORDER BY ms.stock_id DESC
  `;
    } else if (owner_type === "CUSTOMER") {
      query = `
        SELECT
          fgs.stock_id AS source_stock_id,
          fgs.product_id,
          p.product_name,
          fgs.size,
          fgs.batch_number,
          fgs.customer_id,
          c.customer_name AS owner_name,
          fgs.current_balance
        FROM finished_goods_stock fgs
        JOIN products p ON p.product_id = fgs.product_id
        LEFT JOIN customer c ON c.customer_id = fgs.customer_id
        WHERE fgs.customer_id IS NOT NULL
          AND fgs.current_balance > 0
        ORDER BY fgs.stock_id DESC
      `;
    } else {
      query = `
        SELECT
          fgs.stock_id AS source_stock_id,
          fgs.product_id,
          p.product_name,
          fgs.size,
          fgs.batch_number,
          fgs.filling_id,
          c.customer_name AS owner_name,
          fgs.current_balance
        FROM finished_goods_stock fgs
        JOIN products p ON p.product_id = fgs.product_id
        LEFT JOIN filling f ON f.filling_id = fgs.filling_id
        LEFT JOIN customer c ON c.customer_id = f.customer_id
        WHERE fgs.filling_id IS NOT NULL
          AND fgs.current_balance > 0
        ORDER BY fgs.stock_id DESC
      `;
    }

    const [stock] = await db.query(query);

    return res.status(200).json(stock);
  } catch (error) {
    console.error("Get Available Loading Stock Error:", error);
    console.error("SQL ERROR DETAILS:", error.sqlMessage);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Save Lorry Loading

const saveLorryLoading = async (req, res) => {
  let connection;

  try {
    const { lorry_id, items } = req.body;

    if (!lorry_id || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Invalid loading details",
      });
    }

    for (const item of items) {
      if (
        !["COMPANY", "CUSTOMER", "FILLING"].includes(item.owner_type) ||
        !item.source_stock_id ||
        !item.size ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) <= 0
      ) {
        return res.status(400).json({
          message: "Invalid loading item details",
        });
      }
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [lorry] = await connection.query(
      `SELECT lorry_id FROM lorry
       WHERE lorry_id = ? AND is_active = 1`,
      [lorry_id],
    );

    if (lorry.length === 0) {
      throw new Error("Lorry not found or inactive");
    }

    for (const item of items) {
      const { owner_type, source_stock_id, quantity, size, filling_id } = item;

      const sourceTable =
        owner_type === "COMPANY" ? "main_stock" : "finished_goods_stock";

      const sourceOutColumn =
        owner_type === "COMPANY" ? "quantity_out" : "out_quantity";

      let ownerCondition = "";

      if (owner_type === "CUSTOMER") {
        ownerCondition = "AND customer_id IS NOT NULL";
      } else if (owner_type === "FILLING") {
        ownerCondition = "AND filling_id IS NOT NULL";

        if (filling_id) {
          ownerCondition += " AND filling_id = ?";
        }
      }

      const queryParams = [source_stock_id];

      if (owner_type === "FILLING" && filling_id) {
        queryParams.push(filling_id);
      }

      const [sourceRows] = await connection.query(
        owner_type === "COMPANY"
          ? `SELECT ms.stock_id, ms.product_id, ms.batch_number,
                    ms.current_balance, p.size
             FROM main_stock ms
             JOIN products p ON p.product_id = ms.product_id
             WHERE ms.stock_id = ?
             FOR UPDATE`
          : `SELECT stock_id, product_id, batch_number,
                    current_balance, size
             FROM ${sourceTable}
             WHERE stock_id = ?
             ${ownerCondition}
             FOR UPDATE`,
        queryParams,
      );

      if (sourceRows.length === 0) {
        throw new Error("Source stock not found");
      }

      const source = sourceRows[0];
      const loadQty = Number(quantity);

      if (String(source.size) !== String(size)) {
        throw new Error("Selected stock size does not match");
      }

      if (Number(source.current_balance) < loadQty) {
        throw new Error(`Insufficient stock for batch ${source.batch_number}`);
      }

      const [updateResult] = await connection.query(
        `UPDATE ${sourceTable}
         SET current_balance = current_balance - ?,
             ${sourceOutColumn} = COALESCE(${sourceOutColumn}, 0) + ?
         WHERE stock_id = ?
           AND current_balance >= ?`,
        [loadQty, loadQty, source_stock_id, loadQty],
      );

      if (updateResult.affectedRows === 0) {
        throw new Error("Stock update failed");
      }

      await connection.query(
        `INSERT INTO lorry_stock
         (lorry_id, owner_type, source_stock_id,
          product_id, batch_number,
          quantity_in, quantity_out, current_balance)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?)
         ON DUPLICATE KEY UPDATE
         quantity_in = quantity_in + VALUES(quantity_in),
         current_balance = current_balance + VALUES(current_balance)`,
        [
          lorry_id,
          owner_type,
          source_stock_id,
          source.product_id,
          source.batch_number,
          loadQty,
          loadQty,
        ],
      );

      await connection.query(
        `INSERT INTO lorry_loading_history
         (lorry_id, owner_type, source_stock_id,
          product_id, batch_number, quantity)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          lorry_id,
          owner_type,
          source_stock_id,
          source.product_id,
          source.batch_number,
          loadQty,
        ],
      );
    }

    await connection.commit();

    return res.status(200).json({
      message: "Lorry loading saved successfully",
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Save Lorry Loading Error:", error);

    return res.status(400).json({
      message: error.message || "Loading failed",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Get Lorry Operators
const getLorryOperators = async (req, res) => {
  try {
    const [operators] = await db.query(`
      SELECT 
        u.user_id,
        u.username,
        u.email
      FROM users u
      WHERE u.role_id = 4
        AND u.is_active = 1
      ORDER BY u.username ASC
    `);

    res.status(200).json(operators);
  } catch (error) {
    console.error("Get Lorry Operators Error:", error);
    res.status(500).json({ message: "Failed to fetch operators" });
  }
};

// Get Assigned Operator for a Lorry
const getLorryAssignedOperator = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      `
      SELECT 
        u.user_id,
        u.username,
        h.assigned_date,
        h.end_date
      FROM lorry_operator_history h
      JOIN users u ON u.user_id = h.user_id
      WHERE h.lorry_id = ?
        AND h.end_date IS NULL
      LIMIT 1
    `,
      [id],
    );

    res.status(200).json(rows[0] || null);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch assigned operator" });
  }
};

// Assign or Change Lorry Operator
const assignLorryOperator = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { id } = req.params;
    const { user_id } = req.body;

    if (!user_id) {
      return res.status(400).json({
        message: "Please select an operator",
      });
    }

    await connection.beginTransaction();

    // Check lorry
    const [lorry] = await connection.query(
      "SELECT lorry_id FROM lorry WHERE lorry_id = ? AND is_active = 1",
      [id],
    );

    if (lorry.length === 0) {
      throw new Error("Lorry not found or inactive");
    }

    // Check operator
    const [operator] = await connection.query(
      "SELECT user_id FROM users WHERE user_id = ? AND role_id = 4 AND is_active = 1",
      [user_id],
    );

    if (operator.length === 0) {
      throw new Error("Invalid or inactive Lorry Operator");
    }

    // Check current assignment
    const [current] = await connection.query(
      "SELECT user_id FROM lorry_operator_assignment WHERE lorry_id = ?",
      [id],
    );

    if (current.length > 0 && Number(current[0].user_id) === Number(user_id)) {
      await connection.commit();
      return res.status(200).json({
        message: "Operator is already assigned",
      });
    }

    // Check whether operator is assigned to another lorry
    const [otherAssignment] = await connection.query(
      "SELECT lorry_id FROM lorry_operator_assignment WHERE user_id = ?",
      [user_id],
    );

    if (otherAssignment.length > 0) {
      throw new Error("This operator is already assigned to another lorry");
    }

    // Close previous operator history
    if (current.length > 0) {
      await connection.query(
        `UPDATE lorry_operator_history
         SET end_date = NOW()
         WHERE lorry_id = ? AND end_date IS NULL`,
        [id],
      );

      await connection.query(
        "DELETE FROM lorry_operator_assignment WHERE lorry_id = ?",
        [id],
      );
    }

    // Add new assignment
    await connection.query(
      `INSERT INTO lorry_operator_assignment (user_id, lorry_id)
       VALUES (?, ?)`,
      [user_id, id],
    );

    // Save new history
    await connection.query(
      `INSERT INTO lorry_operator_history
       (lorry_id, user_id, assigned_date, end_date)
       VALUES (?, ?, NOW(), NULL)`,
      [id, user_id],
    );

    await connection.commit();

    res.status(200).json({
      message: "Lorry Operator assigned successfully",
    });
  } catch (error) {
    await connection.rollback();
    console.error("Assign Lorry Operator Error:", error);

    res.status(400).json({
      message: error.message || "Operator assignment failed",
    });
  } finally {
    connection.release();
  }
};

// Get Lorry Operator Assignment History
const getLorryOperatorHistory = async (req, res) => {
  try {
    const { id } = req.params;

    const [rows] = await db.query(
      `
      SELECT
        h.history_id,
        l.lorry_number,
        u.user_id,
        u.username,
        h.assigned_date,
        h.end_date,
        TIMESTAMPDIFF(
          DAY,
          h.assigned_date,
          COALESCE(h.end_date, NOW())
        ) AS working_days
      FROM lorry_operator_history h
      JOIN lorry l ON h.lorry_id = l.lorry_id
      JOIN users u ON h.user_id = u.user_id
      WHERE h.lorry_id = ?
      ORDER BY h.assigned_date DESC
      `,
      [id],
    );

    res.status(200).json(rows);
  } catch (error) {
    console.error("Get Lorry Operator History Error:", error);
    res.status(500).json({
      message: "Failed to fetch operator history",
    });
  }
};

// Get Lorry Assigned to Logged-in Operator
const getMyAssignedLorry = async (req, res) => {
  try {
    const { user_id } = req.params;

    const [rows] = await db.query(
      `
      SELECT
        l.lorry_id,
        l.lorry_number,
        l.lorry_name,
        l.driver_name,
        l.driver_phone
      FROM lorry_operator_assignment a
      JOIN lorry l ON l.lorry_id = a.lorry_id
      WHERE a.user_id = ?
        AND l.is_active = 1
      LIMIT 1
      `,
      [user_id],
    );

    res.status(200).json(rows[0] || null);
  } catch (error) {
    console.error("Get My Assigned Lorry Error:", error);
    res.status(500).json({
      message: "Failed to fetch assigned lorry",
    });
  }
};

// Soft Delete Lorry
const deleteLorry = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.query(
      "UPDATE lorry SET is_active = 0 WHERE lorry_id = ? AND is_active = 1",
      [id],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Lorry not found",
      });
    }

    return res.status(200).json({
      message: "Lorry deactivated successfully",
    });
  } catch (error) {
    console.error("Delete Lorry Error:", error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Get Stock Available in Lorries
const getLorryStock = async (req, res) => {
  try {
    const { lorry_id, owner_type } = req.query;

    let query = `
      SELECT
        ls.lorry_stock_id,
        ls.lorry_id,
        l.lorry_number,
        ls.owner_type,
        ls.source_stock_id,
        ls.product_id,
        p.product_name,
        p.size,
        ls.batch_number,
        ls.quantity_in,
        ls.quantity_out,
        ls.current_balance
      FROM lorry_stock ls
      JOIN lorry l ON l.lorry_id = ls.lorry_id
      JOIN products p ON p.product_id = ls.product_id
      WHERE 1 = 1
    `;

    const params = [];

    if (lorry_id) {
      query += " AND ls.lorry_id = ?";
      params.push(lorry_id);
    }

    if (owner_type) {
      if (!["COMPANY", "CUSTOMER", "FILLING"].includes(owner_type)) {
        return res.status(400).json({
          message: "Invalid owner type",
        });
      }

      query += " AND ls.owner_type = ?";
      params.push(owner_type);
    }

    query += " ORDER BY ls.lorry_stock_id DESC";

    const [stock] = await db.query(query, params);

    return res.status(200).json(stock);
  } catch (error) {
    console.error("Get Lorry Stock Error:", error);

    return res.status(500).json({
      message: "Failed to fetch lorry stock",
    });
  }
};

// Get Stock for Logged-in Lorry Operator Distribution
const getLorryDistributionStock = async (req, res) => {
  try {
    const { user_id, owner_type } = req.query;

    // Validate user ID
    if (!user_id) {
      return res.status(400).json({
        message: "User ID is required",
      });
    }

    // Validate owner type
    if (
      owner_type &&
      !["COMPANY", "CUSTOMER", "FILLING"].includes(owner_type)
    ) {
      return res.status(400).json({
        message: "Invalid owner type",
      });
    }

    // Find assigned lorry
    const [assignedLorry] = await db.query(
      `SELECT
          l.lorry_id,
          l.lorry_number
       FROM lorry_operator_assignment a
       JOIN lorry l
         ON l.lorry_id = a.lorry_id
       WHERE a.user_id = ?
         AND l.is_active = 1
       LIMIT 1`,
      [user_id],
    );

    if (assignedLorry.length === 0) {
      return res.status(404).json({
        message: "No assigned lorry found",
      });
    }

    // Get stock belonging only to assigned lorry
    let query = `
      SELECT
        ls.lorry_stock_id,
        ls.lorry_id,
        ls.owner_type,
        ls.source_stock_id,
        ls.product_id,
        p.product_name,
        p.size,
        ls.batch_number,
        ls.current_balance,

        CASE
          WHEN ls.owner_type = 'CUSTOMER'
          THEN fgs.customer_id
          ELSE NULL
        END AS customer_id,

        CASE
          WHEN ls.owner_type = 'FILLING'
          THEN fgs.filling_id
          ELSE NULL
        END AS filling_id

      FROM lorry_stock ls

      JOIN products p
        ON p.product_id = ls.product_id

      LEFT JOIN finished_goods_stock fgs
        ON ls.owner_type IN ('CUSTOMER', 'FILLING')
        AND ls.source_stock_id = fgs.stock_id

      LEFT JOIN main_stock ms
        ON ls.owner_type = 'COMPANY'
        AND ls.source_stock_id = ms.stock_id

      WHERE ls.lorry_id = ?
        AND ls.current_balance > 0
    `;

    const params = [assignedLorry[0].lorry_id];

    // Filter by stock owner
    if (owner_type) {
      query += ` AND ls.owner_type = ?`;
      params.push(owner_type);
    }

    query += ` ORDER BY ls.lorry_stock_id DESC`;

    const [stock] = await db.query(query, params);

    return res.status(200).json({
      lorry: assignedLorry[0],
      stock,
    });
  } catch (error) {
    console.error("Get Lorry Distribution Stock Error:", error);

    return res.status(500).json({
      message: "Failed to fetch lorry distribution stock",
      error: error.message,
    });
  }
};

// Create Distribution from Assigned Lorry Stock
const createLorryDistribution = async (req, res) => {
  let connection;

  try {
    const {
      user_id,
      customer_id,
      distribution_date,
      book_invoice_no,
      payment_method = "Cash",
      remarks,
      items,
    } = req.body;

    if (
      !user_id ||
      !customer_id ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return res.status(400).json({
        message: "Required distribution details are missing",
      });
    }

    for (const item of items) {
      if (
        !item.lorry_stock_id ||
        !item.product_id ||
        !["COMPANY", "CUSTOMER", "FILLING"].includes(item.owner_type) ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) <= 0 ||
        item.unit_price === undefined ||
        item.unit_price === null ||
        item.unit_price === "" ||
        !Number.isFinite(Number(item.unit_price)) ||
        Number(item.unit_price) < 0
      ) {
        return res.status(400).json({
          message: "Invalid distribution item details",
        });
      }
    }

    // CHECK SAME PRODUCT + SIZE UNIT PRICE
    const priceByProductSize = new Map();

    for (const item of items) {
      const [productRows] = await db.query(
        `SELECT size FROM products WHERE product_id = ?`,
        [item.product_id],
      );

      if (productRows.length === 0) {
        return res.status(400).json({
          message: "Invalid product selected",
        });
      }

      const size = String(productRows[0].size || "").trim();
      const key = `${item.product_id}-${size}`;
      const price = Number(item.unit_price).toFixed(2);

      if (priceByProductSize.has(key)) {
        if (priceByProductSize.get(key) !== price) {
          return res.status(400).json({
            message: "Same Product and Size must have the same Unit Price.",
          });
        }
      } else {
        priceByProductSize.set(key, price);
      }
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    // Find the lorry assigned to this operator
    const [assignedLorry] = await connection.query(
      `SELECT l.lorry_id, l.lorry_number
       FROM lorry_operator_assignment a
       JOIN lorry l ON l.lorry_id = a.lorry_id
       WHERE a.user_id = ?
         AND l.is_active = 1
       LIMIT 1
       FOR UPDATE`,
      [user_id],
    );

    if (assignedLorry.length === 0) {
      throw new Error("No assigned lorry found");
    }

    const lorry_id = assignedLorry[0].lorry_id;

    // Create distribution header
    const [distributionResult] = await connection.query(
      `INSERT INTO distribution
      (customer_id, distribution_date, book_invoice_no, remarks, is_active)
      VALUES (?, COALESCE(?, CURDATE()), ?, ?, 1)`,
      [
        customer_id,
        distribution_date,
        book_invoice_no || null,
        remarks || null,
      ],
    );

    const distribution_id = distributionResult.insertId;

    // Process each distribution item
    for (const item of items) {
      const { lorry_stock_id, product_id, owner_type, quantity, unit_price } =
        item;

      const qty = Number(quantity);

      // Lock and verify the selected lorry stock
      const [stockRows] = await connection.query(
        `SELECT
           lorry_stock_id,
           lorry_id,
           owner_type,
           source_stock_id,
           product_id,
           batch_number,
           current_balance
         FROM lorry_stock
         WHERE lorry_stock_id = ?
           AND lorry_id = ?
           AND owner_type = ?
           AND product_id = ?
         FOR UPDATE`,
        [lorry_stock_id, lorry_id, owner_type, product_id],
      );

      if (stockRows.length === 0) {
        throw new Error("Selected stock does not belong to your lorry");
      }

      const stock = stockRows[0];

      if (Number(stock.current_balance) < qty) {
        throw new Error(
          `Insufficient lorry stock for batch ${stock.batch_number}`,
        );
      }

      let item_customer_id = null;
      let item_filling_id = null;

      // Verify CUSTOMER / FILLING source ownership
      if (owner_type === "CUSTOMER" || owner_type === "FILLING") {
        const [sourceRows] = await connection.query(
          `SELECT customer_id, filling_id
           FROM finished_goods_stock
           WHERE stock_id = ?
             AND product_id = ?`,
          [stock.source_stock_id, product_id],
        );

        if (sourceRows.length === 0) {
          throw new Error("Original source stock not found");
        }

        item_customer_id = sourceRows[0].customer_id;
        item_filling_id = sourceRows[0].filling_id;

        if (owner_type === "CUSTOMER" && !item_customer_id) {
          throw new Error("Invalid customer stock");
        }

        if (owner_type === "FILLING" && !item_filling_id) {
          throw new Error("Invalid filling stock");
        }
      }

      // Save distribution item
      await connection.query(
        `INSERT INTO distribution_items
         (
           distribution_id,
           product_id,
           stock_id,
           customer_id,
           filling_id,
           quantity,
           unit_price,
           batch_number,
           is_active,
           lorry_id,
           lorry_stock_id
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          distribution_id,
          product_id,
          stock.source_stock_id,
          item_customer_id,
          item_filling_id,
          qty,
          Number(unit_price),
          stock.batch_number,
          lorry_id,
          lorry_stock_id,
        ],
      );

      // Reduce only the selected lorry stock
      const [updateResult] = await connection.query(
        `UPDATE lorry_stock
         SET current_balance = current_balance - ?,
             quantity_out = quantity_out + ?
         WHERE lorry_stock_id = ?
           AND lorry_id = ?
           AND current_balance >= ?`,
        [qty, qty, lorry_stock_id, lorry_id, qty],
      );

      if (updateResult.affectedRows === 0) {
        throw new Error("Failed to update lorry stock");
      }
    }

    // Create invoice using existing invoice service
    const invoice = await createInvoice(distribution_id, connection);

    // Create pending payment
    await connection.query(
      `INSERT INTO payments
   (distribution_id, payment_status, payment_method, is_active)
   VALUES (?, ?, ?, 1)`,
      [distribution_id, "PENDING", payment_method.toUpperCase()],
    );

    await connection.commit();

    return res.status(201).json({
      message: "Lorry distribution created successfully",
      distribution_id,
      invoice,
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Create Lorry Distribution Error:", error);

    return res.status(400).json({
      message: error.message || "Lorry distribution failed",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Get Distributions Created by Logged-in Lorry Operator
const getMyLorryDistributions = async (req, res) => {
  try {
    const { user_id } = req.query;

    if (!user_id) {
      return res.status(400).json({
        message: "User ID is required",
      });
    }

    // Get distributions made using this operator's assigned lorry stock only
    const [distributions] = await db.query(
      `SELECT
         d.distribution_id,
         d.distribution_date,
         d.customer_id,
         c.customer_name,
         d.book_invoice_no,
         i.invoice_id,
         i.invoice_number,
         i.grand_total
       FROM distribution d
       JOIN customer c
         ON c.customer_id = d.customer_id
       LEFT JOIN invoice i
         ON i.distribution_id = d.distribution_id
         AND i.is_active = 1
       WHERE d.is_active = 1
         AND EXISTS (
           SELECT 1
           FROM distribution_items di
           JOIN lorry_stock ls
             ON ls.lorry_stock_id = di.lorry_stock_id
           JOIN lorry_operator_assignment a
             ON a.lorry_id = ls.lorry_id
           JOIN lorry l
             ON l.lorry_id = ls.lorry_id
           WHERE di.distribution_id = d.distribution_id
             AND di.is_active = 1
             AND di.lorry_stock_id IS NOT NULL
             AND di.lorry_id = ls.lorry_id
             AND a.lorry_id = ls.lorry_id
             AND a.user_id = ?
             AND l.is_active = 1
         )
       ORDER BY d.distribution_id DESC`,
      [user_id],
    );

    // Get only items from the operator's assigned lorry stock
    const [items] = await db.query(
      `SELECT
         di.id,
         di.distribution_id,
         di.product_id,
         p.product_name,
         p.size,
         COALESCE(di.batch_number, ls.batch_number) AS batch_number,
         di.quantity,
         di.unit_price,
         (di.quantity * di.unit_price) AS total,
         di.lorry_id,
         di.lorry_stock_id
       FROM distribution_items di
       JOIN lorry_stock ls
         ON ls.lorry_stock_id = di.lorry_stock_id
       JOIN lorry_operator_assignment a
         ON a.lorry_id = ls.lorry_id
       JOIN lorry l
         ON l.lorry_id = ls.lorry_id
       JOIN products p
         ON p.product_id = di.product_id
       WHERE di.is_active = 1
         AND di.lorry_stock_id IS NOT NULL
         AND di.lorry_id = ls.lorry_id
         AND a.lorry_id = ls.lorry_id
         AND a.user_id = ?
         AND l.is_active = 1
       ORDER BY di.id ASC`,
      [user_id],
    );

    // Attach and group matching items to each distribution
    const result = distributions.map((distribution) => {
      const distributionItems = items.filter(
        (item) =>
          Number(item.distribution_id) === Number(distribution.distribution_id),
      );

      // Group by Product + Size + Unit Price
      const groupedMap = new Map();

      distributionItems.forEach((item) => {
        const key = `${item.product_id}-${item.size}-${Number(item.unit_price).toFixed(2)}`;

        if (!groupedMap.has(key)) {
          groupedMap.set(key, {
            ...item,
            batch_numbers: [],
            quantity: 0,
            total: 0,
          });
        }

        const groupedItem = groupedMap.get(key);

        groupedItem.quantity += Number(item.quantity || 0);
        groupedItem.total += Number(item.total || 0);

        if (
          item.batch_number &&
          !groupedItem.batch_numbers.includes(String(item.batch_number))
        ) {
          groupedItem.batch_numbers.push(String(item.batch_number));
        }
      });

      const groupedItems = Array.from(groupedMap.values()).map((item) => ({
        ...item,
        batch_number: item.batch_numbers.join(", "),
      }));

      const calculatedTotal = groupedItems.reduce(
        (sum, item) => sum + Number(item.total || 0),
        0,
      );

      return {
        ...distribution,
        items: groupedItems,
        total_quantity: groupedItems.reduce(
          (sum, item) => sum + Number(item.quantity || 0),
          0,
        ),
        grand_total: Number(distribution.grand_total) || calculatedTotal,
      };
    });

    return res.status(200).json(result);
  } catch (error) {
    console.error("Get Lorry Distributions Error:", error);

    return res.status(500).json({
      message: "Failed to fetch lorry distributions",
      error: error.sqlMessage || error.message,
    });
  }
};

// Get Invoices Created by Logged-in Lorry Operator
const getMyLorryInvoices = async (req, res) => {
  try {
    const { user_id } = req.query;

    if (!user_id) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const [rows] = await db.query(
      `SELECT
         i.invoice_id,
         i.distribution_id,
         i.invoice_number,
         i.book_invoice_no,
         i.subtotal,
         i.grand_total,
         d.distribution_date,
         d.customer_id,
         c.customer_name,
         pay.payment_status
       FROM invoice i
       JOIN distribution d
         ON d.distribution_id = i.distribution_id
       JOIN customer c
         ON c.customer_id = d.customer_id
       LEFT JOIN payments pay
         ON pay.distribution_id = d.distribution_id
       WHERE i.is_active = 1
         AND d.is_active = 1
         AND EXISTS (
           SELECT 1
           FROM distribution_items di
           JOIN lorry_operator_assignment a
             ON a.lorry_id = di.lorry_id
           JOIN lorry l ON l.lorry_id = a.lorry_id
           WHERE di.distribution_id = d.distribution_id
             AND di.is_active = 1
             AND a.user_id = ?
             AND l.is_active = 1
         )
       ORDER BY i.invoice_id DESC`,
      [user_id],
    );

    return res.status(200).json(rows);
  } catch (error) {
    console.error("Get Lorry Invoices Error:", error);
    return res.status(500).json({
      message: "Failed to fetch lorry invoices",
    });
  }
};

// Get One Distribution Details for Logged-in Lorry Operator
const getMyLorryDistributionById = async (req, res) => {
  try {
    const { user_id } = req.query;
    const { id } = req.params;

    if (!user_id) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const [rows] = await db.query(
      `SELECT
     d.distribution_id,
     d.distribution_date,
     d.customer_id,
     c.customer_name,
     d.book_invoice_no,
     d.remarks,

     di.product_id,
     p.product_name,
     p.size AS stock_size,
     di.quantity,
     di.unit_price,
     di.batch_number,
     di.lorry_id,
     di.lorry_stock_id,

     ls.owner_type AS stock_owner,
     ls.current_balance,
     ls.source_stock_id,

     fgs.filling_id

   FROM distribution d

   JOIN customer c
     ON c.customer_id = d.customer_id

   JOIN distribution_items di
     ON di.distribution_id = d.distribution_id

   JOIN products p
     ON p.product_id = di.product_id

   JOIN lorry_stock ls
     ON ls.lorry_stock_id = di.lorry_stock_id

   LEFT JOIN finished_goods_stock fgs
     ON ls.owner_type = 'FILLING'
     AND ls.source_stock_id = fgs.stock_id

   JOIN lorry_operator_assignment a
     ON a.lorry_id = di.lorry_id

   JOIN lorry l
     ON l.lorry_id = a.lorry_id

   WHERE d.distribution_id = ?
     AND a.user_id = ?
     AND l.is_active = 1
     AND d.is_active = 1
     AND di.is_active = 1`,
      [id, user_id],
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: "Distribution not found",
      });
    }

    return res.status(200).json(rows);
  } catch (error) {
    console.error("Get Distribution Details Error:", error);
    return res.status(500).json({
      message: "Failed to fetch distribution details",
    });
  }
};

const updateMyLorryDistribution = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { id } = req.params;
    const {
      user_id,
      customer_id,
      distribution_date,
      book_invoice_no,
      remarks,
      items,
    } = req.body;

    if (!["CASH", "CHEQUE", "BANK"].includes(payment_method.toUpperCase())) {
      return res.status(400).json({
        message: "Invalid payment method",
      });
    }

    if (!user_id || !customer_id || !distribution_date) {
      return res.status(400).json({
        message: "Required distribution details are missing",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "At least one product is required",
      });
    }

    await connection.beginTransaction();

    // Get operator's assigned lorry
    const [assignments] = await connection.query(
      `SELECT a.lorry_id
       FROM lorry_operator_assignment a
       JOIN lorry l ON l.lorry_id = a.lorry_id
       WHERE a.user_id = ? AND l.is_active = 1
       LIMIT 1 FOR UPDATE`,
      [user_id],
    );

    if (assignments.length === 0) {
      throw new Error("No assigned lorry found");
    }

    const lorry_id = assignments[0].lorry_id;

    // Verify distribution belongs to this operator's lorry
    const [distributions] = await connection.query(
      `SELECT d.distribution_id
       FROM distribution d
       JOIN distribution_items di
         ON di.distribution_id = d.distribution_id
       WHERE d.distribution_id = ?
         AND di.lorry_id = ?
         AND d.is_active = 1
       LIMIT 1 FOR UPDATE`,
      [id, lorry_id],
    );

    if (distributions.length === 0) {
      throw new Error("Distribution not found or access denied");
    }

    // Get old distribution items
    const [oldItems] = await connection.query(
      `SELECT lorry_stock_id, quantity
       FROM distribution_items
       WHERE distribution_id = ? AND is_active = 1`,
      [id],
    );

    // Restore old quantities to lorry stock
    for (const item of oldItems) {
      await connection.query(
        `UPDATE lorry_stock
         SET current_balance = current_balance + ?,
             quantity_out = GREATEST(quantity_out - ?, 0)
         WHERE lorry_stock_id = ? AND lorry_id = ?`,
        [item.quantity, item.quantity, item.lorry_stock_id, lorry_id],
      );
    }

    // Deactivate old distribution items
    await connection.query(
      `UPDATE distribution_items
       SET is_active = 0
       WHERE distribution_id = ? AND is_active = 1`,
      [id],
    );

    // Update distribution header
    await connection.query(
      `UPDATE distribution
       SET customer_id = ?,
           distribution_date = ?,
           book_invoice_no = ?,
           remarks = ?
       WHERE distribution_id = ?`,
      [
        customer_id,
        distribution_date,
        book_invoice_no || null,
        remarks || null,
        id,
      ],
    );

    // Insert updated items and deduct stock
    for (const item of items) {
      const quantity = Number(item.quantity);
      const unit_price = Number(item.unit_price);

      if (
        !item.lorry_stock_id ||
        !item.product_id ||
        !Number.isInteger(quantity) ||
        quantity <= 0 ||
        !Number.isFinite(unit_price) ||
        unit_price < 0
      ) {
        throw new Error("Invalid distribution item details");
      }

      const [stockRows] = await connection.query(
        `SELECT *
         FROM lorry_stock
         WHERE lorry_stock_id = ?
           AND lorry_id = ?
           AND owner_type = ?
           AND product_id = ?
         FOR UPDATE`,
        [item.lorry_stock_id, lorry_id, item.owner_type, item.product_id],
      );

      if (
        stockRows.length === 0 ||
        Number(stockRows[0].current_balance) < quantity
      ) {
        throw new Error("Insufficient lorry stock");
      }

      const stock = stockRows[0];

      let customer_stock_id = null;
      let filling_id = null;

      if (stock.owner_type === "CUSTOMER") {
        customer_stock_id = stock.source_stock_id;
      } else if (stock.owner_type === "FILLING") {
        const [fillingRows] = await connection.query(
          `SELECT filling_id
           FROM finished_goods_stock
           WHERE stock_id = ?`,
          [stock.source_stock_id],
        );

        if (fillingRows.length === 0) {
          throw new Error("Filling stock not found");
        }

        filling_id = fillingRows[0].filling_id;
      }

      await connection.query(
        `INSERT INTO distribution_items
         (
           distribution_id,
           product_id,
           stock_id,
           customer_id,
           filling_id,
           quantity,
           unit_price,
           batch_number,
           is_active,
           lorry_id,
           lorry_stock_id
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          id,
          item.product_id,
          stock.source_stock_id,
          customer_stock_id,
          filling_id,
          quantity,
          unit_price,
          stock.batch_number,
          lorry_id,
          item.lorry_stock_id,
        ],
      );

      await connection.query(
        `UPDATE lorry_stock
         SET current_balance = current_balance - ?,
             quantity_out = quantity_out + ?
         WHERE lorry_stock_id = ?`,
        [quantity, quantity, item.lorry_stock_id],
      );
    }

    await connection.commit();

    return res.status(200).json({
      message: "Distribution updated successfully",
    });
  } catch (error) {
    await connection.rollback();

    return res.status(400).json({
      message: error.message || "Failed to update distribution",
    });
  } finally {
    connection.release();
  }
};

// Delete Distribution Created by Logged-in Lorry Operator
const deleteMyLorryDistribution = async (req, res) => {
  let connection;

  try {
    const { id } = req.params;
    const { user_id } = req.query;

    if (!user_id) {
      return res.status(400).json({
        message: "User ID is required",
      });
    }

    connection = await db.getConnection();
    await connection.beginTransaction();

    // Find operator's assigned lorry
    const [assignments] = await connection.query(
      `SELECT a.lorry_id
       FROM lorry_operator_assignment a
       JOIN lorry l ON l.lorry_id = a.lorry_id
       WHERE a.user_id = ?
         AND l.is_active = 1
       LIMIT 1
       FOR UPDATE`,
      [user_id],
    );

    if (assignments.length === 0) {
      throw new Error("No assigned lorry found");
    }

    const lorry_id = assignments[0].lorry_id;

    // Verify distribution belongs to this lorry
    const [distributions] = await connection.query(
      `SELECT d.distribution_id
       FROM distribution d
       JOIN distribution_items di
         ON di.distribution_id = d.distribution_id
       WHERE d.distribution_id = ?
         AND di.lorry_id = ?
         AND d.is_active = 1
         AND di.is_active = 1
       LIMIT 1
       FOR UPDATE`,
      [id, lorry_id],
    );

    if (distributions.length === 0) {
      throw new Error("Distribution not found or access denied");
    }

    // Check payment status before deleting
    const [payments] = await connection.query(
      `SELECT payment_status
       FROM payments
       WHERE distribution_id = ?
         AND is_active = 1
       FOR UPDATE`,
      [id],
    );

    const hasNonPendingPayment = payments.some(
      (payment) => String(payment.payment_status).toUpperCase() !== "PENDING",
    );

    if (hasNonPendingPayment) {
      throw new Error(
        "Cannot delete this distribution because its payment is already processed",
      );
    }

    // Get active distribution items
    const [items] = await connection.query(
      `SELECT lorry_stock_id, quantity
       FROM distribution_items
       WHERE distribution_id = ?
         AND lorry_id = ?
         AND is_active = 1
       FOR UPDATE`,
      [id, lorry_id],
    );

    if (items.length === 0) {
      throw new Error("No active distribution items found");
    }

    // Restore quantities to lorry stock
    for (const item of items) {
      const [stockResult] = await connection.query(
        `UPDATE lorry_stock
         SET current_balance = current_balance + ?,
             quantity_out = GREATEST(quantity_out - ?, 0)
         WHERE lorry_stock_id = ?
           AND lorry_id = ?`,
        [item.quantity, item.quantity, item.lorry_stock_id, lorry_id],
      );

      if (stockResult.affectedRows === 0) {
        throw new Error("Failed to restore lorry stock");
      }
    }

    // Deactivate distribution items
    await connection.query(
      `UPDATE distribution_items
       SET is_active = 0
       WHERE distribution_id = ?
         AND lorry_id = ?
         AND is_active = 1`,
      [id, lorry_id],
    );

    // Deactivate pending payments
    await connection.query(
      `UPDATE payments
       SET is_active = 0
       WHERE distribution_id = ?
         AND is_active = 1`,
      [id],
    );

    // Deactivate related invoice
    await connection.query(
      `UPDATE invoice
       SET is_active = 0
       WHERE distribution_id = ?
         AND is_active = 1`,
      [id],
    );

    // Deactivate distribution
    await connection.query(
      `UPDATE distribution
       SET is_active = 0
       WHERE distribution_id = ?
        AND is_active = 1`,
      [id],
    );

    await connection.commit();

    return res.status(200).json({
      message: "Distribution deleted successfully and stock restored",
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Delete Lorry Distribution Error:", error);

    return res.status(400).json({
      message: error.message || "Failed to delete distribution",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Get Payments Created by Logged-in Lorry Operator
const getMyLorryPayments = async (req, res) => {
  try {
    const { user_id } = req.query;

    if (!user_id) {
      return res.status(400).json({
        message: "User ID is required",
      });
    }

    const [rows] = await db.query(
      `SELECT
     pay.payment_id,
     pay.distribution_id,
     COALESCE(amounts.amount, 0) AS amount,
     pay.payment_status,
     pay.payment_method,
     pay.cheque_no,
    pay.cheque_date,
    pay.cheque_due_date,
    pay.credit_due_date,
    pay.remarks,
     i.invoice_number,
     i.book_invoice_no,
     c.customer_name
   FROM payments pay
   JOIN distribution d
     ON d.distribution_id = pay.distribution_id
   JOIN customer c
     ON c.customer_id = d.customer_id
   LEFT JOIN invoice i
     ON i.distribution_id = d.distribution_id
   LEFT JOIN (
     SELECT
       distribution_id,
       SUM(quantity * COALESCE(unit_price, 0)) AS amount
     FROM distribution_items
     WHERE is_active = 1
     GROUP BY distribution_id
   ) amounts
     ON amounts.distribution_id = d.distribution_id
   WHERE pay.is_active = 1
     AND d.is_active = 1
     AND EXISTS (
       SELECT 1
       FROM distribution_items di
       JOIN lorry_operator_assignment a
         ON a.lorry_id = di.lorry_id
       JOIN lorry l
         ON l.lorry_id = a.lorry_id
       WHERE di.distribution_id = d.distribution_id
         AND di.is_active = 1
         AND a.user_id = ?
         AND l.is_active = 1
     )
   ORDER BY pay.payment_id DESC`,
      [user_id],
    );

    return res.status(200).json(rows);
  } catch (error) {
    console.error("Get My Lorry Payments Error:", error);

    return res.status(500).json({
      message: "Failed to fetch lorry payments",
    });
  }
};


const updateMyLorryPayment = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      user_id,
      payment_status,
      payment_method,
      cheque_no,
      cheque_date,
      cheque_due_date,
      credit_due_date,
      remarks,
    } = req.body;

    if (!user_id) {
      return res.status(400).json({
        message: "User ID is required",
      });
    }

    const method = String(payment_method || "").toUpperCase();

    if (!["CASH", "BANK", "CHEQUE", "CREDIT"].includes(method)) {
      return res.status(400).json({
        message: "Invalid payment method",
      });
    }

    if (
      method === "CHEQUE" &&
      (!cheque_no || !cheque_date || !cheque_due_date)
    ) {
      return res.status(400).json({
        message: "Cheque number, received date and due date required",
      });
    }

    if (method === "CREDIT" && !credit_due_date) {
      return res.status(400).json({
        message: "Credit due date required",
      });
    }

    const [result] = await db.query(
      `UPDATE payments pay
       SET payment_status = ?,
           payment_method = ?,
           cheque_no = ?,
           cheque_date = ?,
           cheque_due_date = ?,
           credit_due_date = ?,
           remarks = ?,
           paid_date = CASE
             WHEN ? = 'PAID' THEN COALESCE(paid_date, CURDATE())
             ELSE NULL
           END
       WHERE pay.payment_id = ?
         AND pay.is_active = 1
         AND EXISTS (
           SELECT 1
           FROM distribution_items di
           JOIN lorry_operator_assignment a
             ON a.lorry_id = di.lorry_id
           JOIN lorry l
             ON l.lorry_id = a.lorry_id
           WHERE di.distribution_id = pay.distribution_id
             AND di.is_active = 1
             AND a.user_id = ?
             AND l.is_active = 1
         )`,
      [
        payment_status,
        method,
        method === "CHEQUE" ? cheque_no : null,
        method === "CHEQUE" ? cheque_date : null,
        method === "CHEQUE" ? cheque_due_date : null,
        method === "CREDIT" ? credit_due_date : null,
        remarks || null,
        payment_status,
        id,
        user_id,
      ],
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Payment not found or not assigned to your lorry",
      });
    }

    return res.status(200).json({
      message: "Payment updated successfully",
    });
  } catch (error) {
    console.error("Update My Lorry Payment Error:", error);

    return res.status(500).json({
      message: "Failed to update payment",
      error: error.message,
    });
  }
};


// Create Shop Return
const createLorryShopReturn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const {
      user_id,
      distribution_id,
      distribution_item_id,
      return_type,
      return_reason,
      quantity,
      remarks,
    } = req.body;

    const qty = Number(quantity);

    if (
      !user_id ||
      !distribution_id ||
      !distribution_item_id ||
      !["GOOD", "DAMAGED"].includes(return_type) ||
      !Number.isInteger(qty) ||
      qty <= 0
    ) {
      return res.status(400).json({
        message: "Invalid shop return details",
      });
    }

    await connection.beginTransaction();

    // Find operator's assigned lorry
    const [assignments] = await connection.query(
      `SELECT lorry_id
        FROM lorry_operator_assignment
        WHERE user_id = ?
        LIMIT 1
        FOR UPDATE`,
      [user_id],
    );

    if (!assignments.length) {
      throw new Error("No assigned lorry found for this operator");
    }

    const lorryId = assignments[0].lorry_id;

    // Lock the distribution item and its lorry stock
    const [items] = await connection.query(
      `SELECT
          di.id AS distribution_item_id,
          di.distribution_id,
          di.product_id,
          di.quantity AS distributed_quantity,
          di.lorry_id,
          di.lorry_stock_id,
          di.batch_number,
          di.customer_id,
          di.filling_id,
          ls.owner_type
       FROM distribution_items di
       INNER JOIN lorry_stock ls
          ON ls.lorry_stock_id = di.lorry_stock_id
       WHERE di.id = ?
         AND di.distribution_id = ?
         AND di.lorry_id = ?
         AND di.is_active = 1
         AND ls.lorry_id = ?
       FOR UPDATE`,
      [distribution_item_id, distribution_id, lorryId, lorryId],
    );

    if (!items.length) {
      throw new Error("Distribution item not found for this lorry");
    }

    const item = items[0];

    // Check previously returned quantity
    const [previousReturns] = await connection.query(
      `SELECT COALESCE(SUM(quantity), 0) AS returned_quantity
       FROM shop_returns
       WHERE distribution_item_id = ?`,
      [distribution_item_id],
    );

    const alreadyReturned = Number(previousReturns[0].returned_quantity);

    if (alreadyReturned + qty > Number(item.distributed_quantity)) {
      throw new Error(
        `Return quantity exceeds the remaining distributed quantity (${Number(item.distributed_quantity) - alreadyReturned})`,
      );
    }

    let damageId = null;

    if (return_type === "GOOD") {
      // Add good bottles back to the same lorry stock
      await connection.query(
        `UPDATE lorry_stock
         SET current_balance = current_balance + ?,
             quantity_out = GREATEST(quantity_out - ?, 0)
         WHERE lorry_stock_id = ?
           AND lorry_id = ?`,
        [qty, qty, item.lorry_stock_id, lorryId],
      );
    } else {
      // Create damage record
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
         VALUES (NULL, 'Shop Return', ?, ?, 2, ?, NULL, ?, ?, NULL, ?)`,
        [
          "Shop Return - Damaged Bottle",
          qty,
          remarks || null,
          distribution_id,
          item.product_id,
          item.customer_id || null,
        ],
      );

      damageId = damageResult.insertId;

      // Add damaged bottles to Damage Stock
      await connection.query(
        `INSERT INTO damage_stock
         (product_id, batch_number, filling_id, label_material_id,
          quantity, customer_id, damage_id)
         VALUES (?, ?, ?, NULL, ?, ?, ?)`,
        [
          item.product_id,
          item.batch_number || null,
          item.filling_id || null,
          qty,
          item.customer_id || null,
          damageId,
        ],
      );
    }

    // Save shop return record
    await connection.query(
      `INSERT INTO shop_returns
       (
         distribution_id,
         distribution_item_id,
         lorry_id,
         lorry_stock_id,
         product_id,
         customer_id,
         return_type,
         return_reason,
         quantity,
         remarks,
         damage_id
       )
       VALUES (?, ?, ?, ?, ?,?, ?, ?, ?, ?, ?)`,
      [
        distribution_id,
        distribution_item_id,
        lorryId,
        item.lorry_stock_id,
        item.product_id,
        item.customer_id || null,
        return_type,
        return_reason || null,
        qty,
        remarks || null,
        damageId,
      ],
    );

    await connection.commit();

    return res.status(201).json({
      message: "Shop return saved successfully",
      return_id: undefined,
      return_type,
      quantity: qty,
    });
  } catch (error) {
    await connection.rollback();

    console.error("Create Lorry Shop Return Error:", error);

    return res.status(400).json({
      message: error.message || "Failed to save shop return",
    });
  } finally {
    connection.release();
  }
};

const getMyLorryPendingPayments = async (req, res) => {
  try {
    const { user_id } = req.query;

    if (!user_id) {
      return res.status(400).json({
        message: "User ID is required",
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        COALESCE(SUM(
          CASE
            WHEN DATE(d.distribution_date) = CURDATE()
            THEN i.grand_total ELSE 0
          END
        ), 0) AS today_sales,

        COALESCE(SUM(
          CASE
            WHEN MONTH(d.distribution_date) = MONTH(CURDATE())
             AND YEAR(d.distribution_date) = YEAR(CURDATE())
            THEN i.grand_total ELSE 0
          END
        ), 0) AS month_sales,

        COALESCE(SUM(
          CASE
            WHEN p.payment_status = 'PENDING'
            THEN i.grand_total ELSE 0
          END
        ), 0) AS pending_amount,

        COALESCE(SUM(
          CASE
            WHEN p.payment_status = 'PAID'
             AND p.paid_date = CURDATE()
            THEN i.grand_total ELSE 0
          END
        ), 0) AS today_collections

      FROM distribution d

      JOIN invoice i
        ON i.distribution_id = d.distribution_id
        AND i.is_active = 1

      LEFT JOIN payments p
        ON p.distribution_id = d.distribution_id
        AND p.is_active = 1

      WHERE d.is_active = 1

        AND EXISTS (
          SELECT 1
          FROM distribution_items di
          JOIN lorry_stock ls
            ON ls.lorry_stock_id = di.lorry_stock_id
          JOIN lorry_operator_assignment a
            ON a.lorry_id = ls.lorry_id
          WHERE di.distribution_id = d.distribution_id
            AND di.is_active = 1
            AND a.user_id = ?
        )
      `,
      [user_id],
    );

    return res.json({
      today_sales: Number(rows[0].today_sales || 0),
      today_collections: Number(rows[0].today_collections || 0),
      pending_amount: Number(rows[0].pending_amount || 0),
      month_sales: Number(rows[0].month_sales || 0),
    });
  } catch (error) {
    console.error("Lorry Payment Summary Error:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  createLorry,
  getLorries,
  updateLorry,
  deleteLorry,
  getAvailableLoadingStock,
  saveLorryLoading,
  getLorryOperators,
  getLorryAssignedOperator,
  assignLorryOperator,
  getLorryOperatorHistory,
  getMyAssignedLorry,
  getLorryStock,
  getLorryDistributionStock,
  createLorryDistribution,
  getMyLorryDistributions,
  getMyLorryInvoices,
  getMyLorryDistributionById,
  updateMyLorryDistribution,
  deleteMyLorryDistribution,
  getMyLorryPayments,
  updateMyLorryPayment,
  createLorryShopReturn,
  getMyLorryPendingPayments,
};
