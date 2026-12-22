const db = require("../config/db");
const { createInvoice, updateInvoice } = require("../services/invoiceService");
const ExcelJS = require("exceljs");

// =====================================================
// GET ALL DISTRIBUTIONS
// =====================================================

const getDistributions = async (req, res) => {
  try {
    const [headers] = await db.query(`
      SELECT
        d.distribution_id,
        d.customer_id,
        c.customer_name,
        d.distribution_date,
        d.created_at,
        d.book_invoice_no,
        d.remarks,
        i.invoice_number,
        i.invoice_id,
        i.grand_total
      FROM distribution d
      INNER JOIN customer c
        ON d.customer_id = c.customer_id
      LEFT JOIN invoice i
        ON d.distribution_id = i.distribution_id
        AND i.is_active = 1
      WHERE d.is_active = 1
      ORDER BY d.distribution_id DESC
    `);

    const [items] = await db.query(`
      SELECT
        di.distribution_id,
        di.product_id,
        di.stock_id,
        di.customer_id,
        di.filling_id,
        p.product_name,
        p.size,

        CASE
          WHEN di.filling_id IS NOT NULL THEN 'FILLING'
          WHEN di.customer_id IS NULL THEN 'COMPANY'
          ELSE 'CUSTOMER'
        END AS owner_type,

        CASE
          WHEN di.filling_id IS NOT NULL THEN 'Filling'
          WHEN di.customer_id IS NULL THEN 'Company'
          ELSE c.customer_name
        END AS owner_name,

        di.quantity,
        di.unit_price,
        di.batch_number

      FROM distribution_items di
      INNER JOIN products p
        ON di.product_id = p.product_id
      LEFT JOIN customer c
        ON di.customer_id = c.customer_id
      WHERE di.is_active = 1
    `);

    const result = headers.map((h) => {
      const relatedItems = items.filter(
        (item) => Number(item.distribution_id) === Number(h.distribution_id),
      );

      const groupedItems = [];

      relatedItems.forEach((item) => {
        const existing = groupedItems.find(
          (group) =>
            Number(group.product_id) === Number(item.product_id) &&
            group.owner_type === item.owner_type &&
            Number(group.customer_id || 0) === Number(item.customer_id || 0) &&
            Number(group.filling_id || 0) === Number(item.filling_id || 0),
        );

        const allocation = {
          stock_id: item.stock_id,
          batch_number: item.batch_number,
          quantity: Number(item.quantity),
        };

        if (existing) {
          existing.quantity += Number(item.quantity);
          existing.allocations.push(allocation);
        } else {
          groupedItems.push({
            ...item,
            quantity: Number(item.quantity),
            allocations: [allocation],
          });
        }
      });

      const total = groupedItems.reduce(
        (sum, item) => sum + Number(item.quantity) * Number(item.unit_price),
        0,
      );

      return {
        ...h,
        items: groupedItems,
        total,
      };
    });

    res.json(result);
  } catch (err) {
    console.log("Get Distributions Error:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};

// =====================================================
// CREATE DISTRIBUTION
// + STOCK REDUCE
// + INVOICE
// + PAYMENT
// =====================================================

const createDistribution = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const {
      customer_id,
      book_invoice_no,
      remarks,
      payment_method = "CASH",
      items,
    } = req.body;

     console.log("BACKEND PAYMENT METHOD:", payment_method);

    // =================================================
    // VALIDATE ITEMS
    // =================================================

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("At least one distribution item is required");
    }

    // =================================================
    // CREATE DISTRIBUTION HEADER
    // =================================================

    const [result] = await connection.query(
      `
      INSERT INTO distribution
      (
        customer_id,
        distribution_date,
        book_invoice_no,
        remarks,
        payment_method,
        is_active
      )
      VALUES (?, CURDATE(), ?, ?, ?, 1)
      `,
      [customer_id, book_invoice_no, remarks , payment_method,],
    );

    const distribution_id = result.insertId;

    // GET CURRENT DISTRIBUTION BATCH MODE
    const [settings] = await connection.query(`
        SELECT batch_selection_mode
        FROM distribution_settings
        WHERE id = 1
    `);

    const batchMode = settings[0]?.batch_selection_mode || "FIFO";

    // =================================================
    // INSERT ITEMS + REDUCE STOCK
    // =================================================

    for (const item of items) {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unit_price);

      // -----------------------------------------------
      // CUSTOMER ID
      // -----------------------------------------------

      const itemCustomerId =
        item.customer_id === null ||
        item.customer_id === "" ||
        item.customer_id === undefined
          ? null
          : Number(item.customer_id);

      // -----------------------------------------------
      // FILLING ID
      // -----------------------------------------------

      const fillingId =
        item.filling_id === null ||
        item.filling_id === "" ||
        item.filling_id === undefined
          ? null
          : String(item.filling_id);

      const stockType = fillingId
        ? "FILLING"
        : itemCustomerId
          ? "CUSTOMER"
          : "COMPANY";

      const stockTable =
        stockType === "COMPANY" ? "main_stock" : "finished_goods_stock";
      // -----------------------------------------------
      // BASIC VALIDATION
      // -----------------------------------------------

      if (!productId) {
        throw new Error("Product is required");
      }

      if (!quantity || quantity <= 0) {
        throw new Error(`Invalid quantity for product ${productId}`);
      }

      // =================================================
      // CHECK EXACT STOCK
      //
      // COMPANY:
      //   customer_id = NULL
      //   filling_id  = NULL
      //
      // CUSTOMER:
      //   customer_id = selected customer
      //   filling_id  = NULL
      //
      // FILLING:
      //   customer_id = NULL
      //   filling_id  = F001 / F002
      // =================================================

      let stockQuery = "";
      let stockParams = [];

      if (stockType === "COMPANY") {
        stockQuery = `
    SELECT stock_id, batch_number, current_balance, created_at
    FROM main_stock
    WHERE product_id = ?
      AND current_balance > 0
    ORDER BY created_at ASC
    FOR UPDATE
  `;
        stockParams = [productId];
      } else if (stockType === "CUSTOMER") {
        stockQuery = `
    SELECT stock_id, batch_number, current_balance, created_at
    FROM finished_goods_stock
    WHERE product_id = ?
      AND customer_id = ?
      AND filling_id IS NULL
      AND current_balance > 0
    ORDER BY created_at ASC
    FOR UPDATE
  `;
        stockParams = [productId, itemCustomerId];
      } else {
        stockQuery = `
        SELECT stock_id, batch_number, current_balance, created_at
        FROM finished_goods_stock
        WHERE product_id = ?
          AND filling_id = ?
          AND customer_id IS NULL
          AND current_balance > 0
        ORDER BY created_at ASC
        FOR UPDATE
      `;
        stockParams = [productId, fillingId];
      }

      const [stock] = await connection.query(stockQuery, stockParams);

      if (stock.length === 0) {
        throw new Error(
          `Stock not found for product ${productId}` +
            (fillingId ? ` and filling ${fillingId}` : ""),
        );
      }

      // CHECK AVAILABLE STOCK
      if (stock.length === 0) {
        throw new Error(`Stock not found for product ${productId}`);
      }

      // MANUAL MODE - CHECK SELECTED BATCH
      // MANUAL MODE - VALIDATE SELECTED BATCH ALLOCATIONS
      if (batchMode === "MANUAL") {
        if (!Array.isArray(item.allocations) || item.allocations.length === 0) {
          throw new Error(
            `At least one batch is required for product ${productId}`,
          );
        }

        const allocationTotal = item.allocations.reduce(
          (total, allocation) => total + Number(allocation.quantity || 0),
          0,
        );

        if (allocationTotal !== quantity) {
          throw new Error(
            `Batch allocation total does not match distribution quantity for product ${productId}`,
          );
        }

        for (const allocation of item.allocations) {
          const selectedBatch = stock.find(
            (row) => String(row.stock_id) === String(allocation.stock_id),
          );

          if (!selectedBatch) {
            throw new Error(
              `Selected batch not found: ${allocation.batch_number}`,
            );
          }

          const allocationQuantity = Number(allocation.quantity);

          if (
            !Number.isInteger(allocationQuantity) ||
            allocationQuantity <= 0
          ) {
            throw new Error(
              `Invalid quantity for batch ${allocation.batch_number}`,
            );
          }

          if (allocationQuantity > Number(selectedBatch.current_balance)) {
            throw new Error(
              `Insufficient stock in batch ${allocation.batch_number}`,
            );
          }
        }
      }

      // =================================================
      // INSERT DISTRIBUTION ITEM
      // =================================================
      // ALLOCATE STOCK BY BATCH
      let remainingQty = quantity;

      if (batchMode === "MANUAL") {
        for (const allocation of item.allocations) {
          const batch = stock.find(
            (row) => String(row.stock_id) === String(allocation.stock_id),
          );

          const deductQty = Number(allocation.quantity);

          await connection.query(
            `
      INSERT INTO distribution_items
      (
        distribution_id,
        product_id,
        stock_id,
        customer_id,
        filling_id,
        batch_number,
        quantity,
        unit_price,
        is_active
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
      `,
            [
              distribution_id,
              productId,
              batch.stock_id,
              itemCustomerId,
              fillingId,
              String(batch.batch_number),
              deductQty,
              unitPrice,
            ],
          );

          const [updateStockResult] = await connection.query(
            `
      UPDATE ${stockTable}
      SET current_balance = current_balance - ?
      WHERE stock_id = ?
        AND current_balance >= ?
      `,
            [deductQty, batch.stock_id, deductQty],
          );

          if (updateStockResult.affectedRows === 0) {
            throw new Error(
              `Failed to reduce stock for batch ${batch.batch_number}`,
            );
          }
        }
      } else {
        for (const batch of stock) {
          if (remainingQty <= 0) break;

          const availableQty = Number(batch.current_balance);
          const deductQty = Math.min(remainingQty, availableQty);

          await connection.query(
            `
      INSERT INTO distribution_items
      (
        distribution_id,
        product_id,
        stock_id,
        customer_id,
        filling_id,
        batch_number,
        quantity,
        unit_price,
        is_active
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
      `,
            [
              distribution_id,
              productId,
              batch.stock_id,
              itemCustomerId,
              fillingId,
              String(batch.batch_number),
              deductQty,
              unitPrice,
            ],
          );

          const [updateStockResult] = await connection.query(
            `
      UPDATE ${stockTable}
      SET current_balance = current_balance - ?
      WHERE stock_id = ?
        AND current_balance >= ?
      `,
            [deductQty, batch.stock_id, deductQty],
          );

          if (updateStockResult.affectedRows === 0) {
            throw new Error(
              `Failed to reduce stock for batch ${batch.batch_number}`,
            );
          }

          remainingQty -= deductQty;
        }
      }
      if (batchMode !== "MANUAL" && remainingQty > 0) {
        throw new Error(
          `Insufficient stock for product ${productId}. Remaining: ${remainingQty}`,
        );
      }
    }

    // =================================================
    // CREATE INVOICE
    // =================================================

    const invoice = await createInvoice(distribution_id, connection);

    // =================================================
    // CREATE PAYMENT
    // =================================================

    await connection.query(
      `
      INSERT INTO payments
      (
        distribution_id,
        payment_status,
        payment_method,
        is_active
      )
      VALUES (?, ?, ?, 1)
      `,
      [distribution_id, "PENDING", payment_method.toUpperCase()],
    );

    // =================================================
    // UPDATE EXISTING INVOICE
    // =================================================

    // await updateInvoice(Number(distribution_id), connection);
    // =================================================
    // COMMIT
    // =================================================

    await connection.commit();

    res.json({
      success: true,
      message: "Distribution created successfully",
      distribution_id,
      invoice,
    });
  } catch (err) {
    await connection.rollback();

    console.log("Create Distribution Error:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  } finally {
    connection.release();
  }
};

// =====================================================
// GET FINISHED GOODS STOCK
// =====================================================
const getFinishedGoodsStock = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        stock_id,
        product_id,
        current_balance,
        NULL AS customer_id,
        NULL AS filling_id,
        batch_number,
        product_name,
        size,
        'COMPANY' AS owner_type,
        'Company' AS owner_name
      FROM main_stock
      INNER JOIN products USING (product_id)
      WHERE current_balance > 0

      UNION ALL

      SELECT
        fgs.stock_id,
        fgs.product_id,
        fgs.current_balance,
        fgs.customer_id,
        fgs.filling_id,
        fgs.batch_number,
        p.product_name,
        p.size,

        CASE
          WHEN fgs.filling_id IS NOT NULL THEN 'FILLING'
          WHEN fgs.customer_id IS NULL THEN 'COMPANY'
          ELSE 'CUSTOMER'
        END AS owner_type,

        CASE
          WHEN fgs.filling_id IS NOT NULL THEN 'Filling'
          WHEN fgs.customer_id IS NULL THEN 'Company'
          ELSE c.customer_name
        END AS owner_name

      FROM finished_goods_stock fgs
      INNER JOIN products p
        ON fgs.product_id = p.product_id
      LEFT JOIN customer c
        ON fgs.customer_id = c.customer_id
      WHERE fgs.current_balance > 0

      ORDER BY product_name, size
    `);

    res.json(rows);
  } catch (err) {
    console.log("Get Finished Goods Stock Error:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};

// =====================================================
// EXPORT MONTHLY DISTRIBUTION
// =====================================================

const exportMonthlyDistribution = async (req, res) => {
  try {
    const { month } = req.query;

    const [rows] = await db.query(
      `
      SELECT
        d.distribution_id,
        d.distribution_date,
        d.book_invoice_no,
        d.remarks,

        c.customer_name,

        p.product_name,
        p.size,

        di.filling_id,

        CASE
          WHEN di.filling_id IS NOT NULL
            THEN 'FILLING'
          WHEN di.customer_id IS NULL
            THEN 'COMPANY'
          ELSE 'CUSTOMER'
        END AS owner_type,

        di.quantity,
        di.unit_price,

        (
          di.quantity * di.unit_price
        ) AS total_price,

        i.invoice_number

      FROM distribution d

      LEFT JOIN customer c
        ON d.customer_id = c.customer_id

      LEFT JOIN distribution_items di
        ON d.distribution_id = di.distribution_id
        AND di.is_active = 1

      LEFT JOIN products p
        ON di.product_id = p.product_id

      LEFT JOIN invoice i
        ON d.distribution_id = i.distribution_id
        AND i.is_active = 1

      WHERE d.is_active = 1

      AND DATE_FORMAT(
        d.distribution_date,
        '%Y-%m'
      ) = ?

      ORDER BY d.distribution_id DESC
      `,
      [month],
    );

    const workbook = new ExcelJS.Workbook();

    const sheet = workbook.addWorksheet("Distribution Report");

    sheet.columns = [
      {
        header: "ID",
        key: "distribution_id",
        width: 10,
      },

      {
        header: "Date",
        key: "distribution_date",
        width: 15,
      },

      {
        header: "Customer",
        key: "customer_name",
        width: 25,
      },

      {
        header: "Product",
        key: "product_name",
        width: 25,
      },

      {
        header: "Size",
        key: "size",
        width: 15,
      },

      {
        header: "Owner",
        key: "owner_type",
        width: 15,
      },

      {
        header: "Filling ID",
        key: "filling_id",
        width: 15,
      },

      {
        header: "Quantity",
        key: "quantity",
        width: 15,
      },

      {
        header: "Price",
        key: "unit_price",
        width: 15,
      },

      {
        header: "Total",
        key: "total_price",
        width: 15,
      },

      {
        header: "Invoice",
        key: "invoice_number",
        width: 20,
      },

      {
        header: "Book Invoice No",
        key: "book_invoice_no",
        width: 20,
      },
    ];

    rows.forEach((row) => {
      sheet.addRow(row);
    });

    sheet.getRow(1).font = {
      bold: true,
    };

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=Distribution_${month}.xlsx`,
    );

    await workbook.xlsx.write(res);

    res.end();
  } catch (err) {
    console.log("Export Distribution Error:", err);

    res.status(500).json({
      message: err.message,
    });
  }
};

// =====================================================
// DELETE DISTRIBUTION
// RESTORE EXACT STOCK
// =====================================================

const deleteDistribution = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const { id } = req.params;

    await connection.beginTransaction();

    // =================================================
    // GET OLD ITEMS
    // =================================================

    const [items] = await connection.query(
      `
      SELECT
        product_id,
        stock_id,
        batch_number,
        customer_id,
        filling_id,
        quantity

      FROM distribution_items

      WHERE distribution_id = ?

      AND is_active = 1
      `,
      [id],
    );

    // =================================================
    // RESTORE EXACT STOCK
    // =================================================

    for (const item of items) {
      if (!item.stock_id) {
        throw new Error(
          `Cannot safely restore old distribution stock for product ${item.product_id}. Stock ID is missing.`,
        );
      }

      const stockTable =
        item.customer_id == null && item.filling_id == null
          ? "main_stock"
          : "finished_goods_stock";

      const [restoreResult] = await connection.query(
        `
      UPDATE ${stockTable}
      SET current_balance = current_balance + ?
      WHERE stock_id = ?
    `,
        [Number(item.quantity), Number(item.stock_id)],
      );

      if (restoreResult.affectedRows === 0) {
        throw new Error(
          `Unable to restore stock for product ${item.product_id}`,
        );
      }
    }

    // =================================================
    // DISABLE DISTRIBUTION ITEMS
    // =================================================

    await connection.query(
      `
      UPDATE distribution_items

      SET is_active = 0

      WHERE distribution_id = ?
      `,
      [id],
    );

    // =================================================
    // DISABLE INVOICE ITEMS
    // =================================================

    await connection.query(
      `
      UPDATE invoice_items

      SET is_active = 0

      WHERE invoice_id IN
      (
        SELECT invoice_id
        FROM invoice
        WHERE distribution_id = ?
      )
      `,
      [id],
    );

    // =================================================
    // DISABLE INVOICE
    // =================================================

    await connection.query(
      `
      UPDATE invoice

      SET is_active = 0

      WHERE distribution_id = ?
      `,
      [id],
    );

    // =================================================
    // DISABLE PAYMENT
    // =================================================

    await connection.query(
      `
      UPDATE payments

      SET is_active = 0

      WHERE distribution_id = ?
      `,
      [id],
    );

    // =================================================
    // DISABLE DISTRIBUTION
    // =================================================

    await connection.query(
      `
      UPDATE distribution

      SET is_active = 0

      WHERE distribution_id = ?
      `,
      [id],
    );

    await connection.commit();

    res.json({
      success: true,
      message: "Distribution deleted and stock restored",
    });
  } catch (err) {
    await connection.rollback();

    console.log("Delete Distribution Error:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  } finally {
    connection.release();
  }
};

// =====================================================
// UPDATE DISTRIBUTION
// RESTORE OLD STOCK
// APPLY NEW STOCK
// =====================================================

const updateDistribution = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const { customer_id, book_invoice_no, remarks, payment_method,items } = req.body;

    // =================================================
    // VALIDATE ITEMS
    // =================================================

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("At least one distribution item is required");
    }

    // =================================================
    // 1. GET OLD ITEMS
    // =================================================

    const [oldItems] = await connection.query(
      `
        SELECT
          product_id,
          stock_id,
          batch_number,
          customer_id,
          filling_id,
          quantity

        FROM distribution_items

        WHERE distribution_id = ?

        AND is_active = 1
        `,
      [id],
    );

    // =================================================
    // 2. RESTORE OLD STOCK
    // =================================================

    for (const item of oldItems) {
      if (!item.stock_id) {
        throw new Error(
          `Cannot safely restore old stock for product ${item.product_id}. Stock ID is missing.`,
        );
      }

      const stockTable =
        item.customer_id == null && item.filling_id == null
          ? "main_stock"
          : "finished_goods_stock";

      const [restoreResult] = await connection.query(
        `
      UPDATE ${stockTable}
      SET current_balance = current_balance + ?
      WHERE stock_id = ?
    `,
        [Number(item.quantity), Number(item.stock_id)],
      );

      if (restoreResult.affectedRows === 0) {
        throw new Error(
          `Unable to restore old stock for product ${item.product_id}`,
        );
      }
    }

    // =================================================
    // 3. DISABLE OLD ITEMS
    // =================================================

    await connection.query(
      `
      UPDATE distribution_items

      SET is_active = 0

      WHERE distribution_id = ?
      `,
      [id],
    );

    // =================================================
    // 4. UPDATE HEADER
    // =================================================

    await connection.query(
      `
      UPDATE distribution

      SET
        customer_id = ?,
       
        book_invoice_no = ?,
        remarks = ?
        payment_method = ?

      WHERE distribution_id = ?
      `,
      [customer_id, book_invoice_no, remarks, payment_method, id],
    );

    // =================================================
    // 5. INSERT NEW ITEMS + REDUCE STOCK
    // =================================================

    // Get current batch selection mode
    const [settings] = await connection.query(`
      SELECT batch_selection_mode
      FROM distribution_settings
      WHERE id = 1
    `);

    const batchMode = settings[0]?.batch_selection_mode || "FIFO";

    for (const item of items) {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unit_price);

      const itemCustomerId =
        item.customer_id === null ||
        item.customer_id === "" ||
        item.customer_id === undefined
          ? null
          : Number(item.customer_id);

      const fillingId =
        item.filling_id === null ||
        item.filling_id === "" ||
        item.filling_id === undefined
          ? null
          : String(item.filling_id);

      const stockType = fillingId
        ? "FILLING"
        : itemCustomerId
          ? "CUSTOMER"
          : "COMPANY";

      const stockTable =
        stockType === "COMPANY" ? "main_stock" : "finished_goods_stock";

      if (!productId || !Number.isInteger(productId)) {
        throw new Error("Invalid product");
      }

      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new Error(`Invalid quantity for product ${productId}`);
      }

      let stockQuery = "";
      let stockParams = [];

      if (stockType === "COMPANY") {
        stockQuery = `
      SELECT stock_id, batch_number, current_balance, created_at
      FROM main_stock
      WHERE product_id = ?
        AND current_balance > 0
      ORDER BY created_at ASC
      FOR UPDATE
    `;
        stockParams = [productId];
      } else if (stockType === "CUSTOMER") {
        stockQuery = `
      SELECT stock_id, batch_number, current_balance, created_at
      FROM finished_goods_stock
      WHERE product_id = ?
        AND customer_id = ?
        AND filling_id IS NULL
        AND current_balance > 0
      ORDER BY created_at ASC
      FOR UPDATE
    `;
        stockParams = [productId, itemCustomerId];
      } else {
        stockQuery = `
      SELECT stock_id, batch_number, current_balance, created_at
      FROM finished_goods_stock
      WHERE product_id = ?
        AND filling_id = ?
        AND customer_id IS NULL
        AND current_balance > 0
      ORDER BY created_at ASC
      FOR UPDATE
    `;
        stockParams = [productId, fillingId];
      }

      const [stock] = await connection.query(stockQuery, stockParams);

      if (stock.length === 0) {
        throw new Error(`Stock not found for product ${productId}`);
      }

      let remainingQty = quantity;

      if (batchMode === "MANUAL") {
        if (!Array.isArray(item.allocations) || item.allocations.length === 0) {
          throw new Error(
            `At least one batch is required for product ${productId}`,
          );
        }

        const allocationTotal = item.allocations.reduce(
          (total, allocation) => total + Number(allocation.quantity || 0),
          0,
        );

        if (allocationTotal !== quantity) {
          throw new Error(
            `Batch allocation total does not match distribution quantity for product ${productId}`,
          );
        }

        for (const allocation of item.allocations) {
          const batch = stock.find(
            (row) => String(row.stock_id) === String(allocation.stock_id),
          );

          const deductQty = Number(allocation.quantity);

          if (!batch) {
            throw new Error(
              `Selected batch not found: ${allocation.batch_number}`,
            );
          }

          if (!Number.isInteger(deductQty) || deductQty <= 0) {
            throw new Error(
              `Invalid quantity for batch ${allocation.batch_number}`,
            );
          }

          if (deductQty > Number(batch.current_balance)) {
            throw new Error(
              `Insufficient stock in batch ${allocation.batch_number}`,
            );
          }

          await connection.query(
            `
      INSERT INTO distribution_items
      (
        distribution_id,
        product_id,
        stock_id,
        customer_id,
        filling_id,
        batch_number,
        quantity,
        unit_price,
        is_active
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
      `,
            [
              id,
              productId,
              batch.stock_id,
              itemCustomerId,
              fillingId,
              String(batch.batch_number),
              deductQty,
              unitPrice,
            ],
          );

          const [updateStockResult] = await connection.query(
            `
      UPDATE ${stockTable}
      SET current_balance = current_balance - ?
      WHERE stock_id = ?
        AND current_balance >= ?
      `,
            [deductQty, batch.stock_id, deductQty],
          );

          if (updateStockResult.affectedRows === 0) {
            throw new Error(
              `Failed to reduce stock for batch ${batch.batch_number}`,
            );
          }
        }
      } else {
        for (const batch of stock) {
          if (remainingQty <= 0) break;

          const availableQty = Number(batch.current_balance);
          const deductQty = Math.min(remainingQty, availableQty);

          await connection.query(
            `
      INSERT INTO distribution_items
      (
        distribution_id,
        product_id,
        stock_id,
        customer_id,
        filling_id,
        batch_number,
        quantity,
        unit_price,
        is_active
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
      `,
            [
              id,
              productId,
              batch.stock_id,
              itemCustomerId,
              fillingId,
              String(batch.batch_number),
              deductQty,
              unitPrice,
            ],
          );

          const [updateStockResult] = await connection.query(
            `
      UPDATE ${stockTable}
      SET current_balance = current_balance - ?
      WHERE stock_id = ?
        AND current_balance >= ?
      `,
            [deductQty, batch.stock_id, deductQty],
          );

          if (updateStockResult.affectedRows === 0) {
            throw new Error(
              `Failed to reduce stock for batch ${batch.batch_number}`,
            );
          }

          remainingQty -= deductQty;
        }

        if (remainingQty > 0) {
          throw new Error(
            `Insufficient stock for product ${productId}. Remaining: ${remainingQty}`,
          );
        }
      }
    }
    // =================================================
    // COMMIT
    // =================================================

    await connection.commit();

    res.json({
      success: true,
      message: "Distribution updated successfully",
    });
  } catch (err) {
    await connection.rollback();

    console.log("Update Distribution Error:", err);

    res.status(500).json({
      success: false,
      message: err.message,
    });
  } finally {
    connection.release();
  }
};

// =====================================================
// MODULE EXPORTS
// =====================================================

module.exports = {
  getDistributions,
  createDistribution,
  deleteDistribution,
  exportMonthlyDistribution,
  updateDistribution,
  getFinishedGoodsStock,
};
