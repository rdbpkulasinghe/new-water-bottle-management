const db = require("../config/db");

const getRawMaterialIn = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        rmi.*,
        mn.material_name,
        mt.material_type_name,
        ms.size_name,
        s.supplier_name
      FROM raw_material_in rmi
      LEFT JOIN raw_material rm 
        ON rmi.material_id = rm.material_id
      LEFT JOIN material_names mn
        ON rm.material_name_id = mn.material_name_id
      LEFT JOIN material_type mt
        ON rm.material_type_id = mt.material_type_id
      LEFT JOIN material_size ms
        ON rm.material_size_id = ms.material_size_id
      LEFT JOIN supplier s 
        ON rm.supplier_id = s.supplier_id
      ORDER BY rmi.raw_in_id DESC
    `);

    res.status(200).json(rows);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch raw material in",
      error: error.message,
    });
  }
};

const createRawMaterialIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { in_date, invoice_no, items } = req.body;

    // 1. VALIDATION
    if (!in_date || !invoice_no?.trim()) {
      throw new Error("Date and invoice number are required");
    }

    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("Please select at least one material");
    }

    const materialIds = items.map((item) => Number(item.material_id));

    if (
      materialIds.some((id) => !Number.isInteger(id) || id <= 0) ||
      new Set(materialIds).size !== materialIds.length
    ) {
      throw new Error("Invalid or duplicate material selection");
    }

    const insertedIds = [];

    // 2. PROCESS EACH MATERIAL
    for (const item of items) {
      const { material_id, quantity, unit_price } = item;

      const qty = Number(quantity);
      const price = Number(unit_price);

      if (
        !Number.isFinite(qty) ||
        !Number.isFinite(price) ||
        qty <= 0 ||
        price <= 0
      ) {
        throw new Error("Invalid quantity or unit price");
      }

      const total_price = qty * price;

      // 3. GET MATERIAL DETAILS
      const [materialRows] = await connection.query(
        `SELECT material_id, customer_id, supplier_id
         FROM raw_material
         WHERE material_id = ?`,
        [material_id],
      );

      if (materialRows.length === 0) {
        throw new Error(`Material ${material_id} not found`);
      }

      const material = materialRows[0];
      const customer_id = material.customer_id;

      // 4. INSERT RAW MATERIAL IN
      const [result] = await connection.query(
        `INSERT INTO raw_material_in
          (
            material_id,
            supplier_id,
            in_date,
            quantity,
            unit_price,
            total_price,
            invoice_no
          )
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          material_id,
          material.supplier_id,
          in_date,
          qty,
          price,
          total_price,
          invoice_no.trim(),
        ],
      );

      insertedIds.push(result.insertId);

      // 5. CHECK EXISTING STOCK
      const [stock] = await connection.query(
        `SELECT *
         FROM raw_material_stock
         WHERE material_id = ?
         AND customer_id <=> ?
         FOR UPDATE`,
        [material_id, customer_id],
      );

      // 6. INSERT OR UPDATE STOCK
      if (stock.length === 0) {
        await connection.query(
          `INSERT INTO raw_material_stock
            (
              material_id,
              customer_id,
              total_in_qty,
              total_issue_qty,
              current_balance
            )
            VALUES (?, ?, ?, 0, ?)`,
          [material_id, customer_id, qty, qty],
        );
      } else {
        await connection.query(
          `UPDATE raw_material_stock
           SET
             total_in_qty = total_in_qty + ?,
             current_balance = current_balance + ?
           WHERE material_id = ?
           AND customer_id <=> ?`,
          [qty, qty, material_id, customer_id],
        );
      }
    }

    // 7. COMMIT
    await connection.commit();

    res.status(201).json({
      success: true,
      message: "Raw materials added successfully",
      inserted_count: insertedIds.length,
      ids: insertedIds,
    });
  } catch (error) {
    await connection.rollback();

    console.log("Raw Material In Error:", error);

    res.status(500).json({
      success: false,
      message: error.message || "Failed to create material in",
    });
  } finally {
    connection.release();
  }
};

// ======================================================
// DELETE RAW MATERIAL IN (SOFT BUSINESS DELETE)
// ======================================================
const deleteRawMaterialIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const [rows] = await connection.query(
      `SELECT * FROM raw_material_in WHERE raw_in_id = ?`,
      [id],
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Record not found",
      });
    }

    const record = rows[0];

    // 1. DELETE RECORD
    await connection.query(`DELETE FROM raw_material_in WHERE raw_in_id = ?`, [
      id,
    ]);

    // 2. REVERSE STOCK
    await connection.query(
      `UPDATE raw_material_stock
       SET total_in_qty = total_in_qty - ?,
           current_balance = current_balance - ?
       WHERE material_id = ?`,
      [record.quantity, record.quantity, record.material_id],
    );

    await connection.commit();

    res.status(200).json({
      success: true,
      message: "Deleted successfully",
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to delete",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

// ======================================================
// UPDATE RAW MATERIAL IN
// ======================================================
const updateRawMaterialIn = async (req, res) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const { id } = req.params;

    const { material_id, in_date, quantity, unit_price, invoice_no } = req.body;

    const total_price = Number(quantity) * Number(unit_price);

    // 1. GET OLD RECORD
    const [oldRows] = await connection.query(
      `SELECT * FROM raw_material_in WHERE raw_in_id = ?`,
      [id],
    );

    if (oldRows.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Record not found",
      });
    }

    const old = oldRows[0];

    // 2. REVERSE OLD STOCK
    await connection.query(
      `UPDATE raw_material_stock
       SET total_in_qty = total_in_qty - ?,
           current_balance = current_balance - ?
       WHERE material_id = ?`,
      [old.quantity, old.quantity, old.material_id],
    );

    // 3. UPDATE RECORD
    await connection.query(
      `UPDATE raw_material_in
       SET material_id = ?,
           in_date = ?,
           quantity = ?,
           unit_price = ?,
           total_price = ?,
           invoice_no = ?
       WHERE raw_in_id = ?`,
      [material_id, in_date, quantity, unit_price, total_price, invoice_no, id],
    );

    // 4. APPLY NEW STOCK
    const [stock] = await connection.query(
      `SELECT * FROM raw_material_stock WHERE material_id = ?`,
      [material_id],
    );

    if (stock.length === 0) {
      await connection.query(
        `INSERT INTO raw_material_stock
          (material_id, total_in_qty, total_issue_qty, current_balance)
         VALUES (?, ?, 0, ?)`,
        [material_id, quantity, quantity],
      );
    } else {
      await connection.query(
        `UPDATE raw_material_stock
         SET total_in_qty = total_in_qty + ?,
             current_balance = current_balance + ?
         WHERE material_id = ?`,
        [quantity, quantity, material_id],
      );
    }

    await connection.commit();

    res.status(200).json({
      success: true,
      message: "Updated successfully",
    });
  } catch (error) {
    await connection.rollback();
    console.log(error);

    res.status(500).json({
      success: false,
      message: "Failed to update",
      error: error.message,
    });
  } finally {
    connection.release();
  }
};

const ExcelJS = require("exceljs");

const exportMonthlyRawMaterialIn = async (req, res) => {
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
        rmi.raw_in_id,
        rmi.in_date,
        rmi.quantity,
        rmi.unit_price,
        rmi.total_price,
        rmi.invoice_no,

        mn.material_name,
        mt.material_type_name,
        ms.size_name,
        s.supplier_name

      FROM raw_material_in rmi

      LEFT JOIN raw_material rm 
        ON rmi.material_id = rm.material_id

      LEFT JOIN material_names mn
        ON rm.material_name_id = mn.material_name_id

      LEFT JOIN material_type mt
        ON rm.material_type_id = mt.material_type_id

      LEFT JOIN material_size ms
        ON rm.material_size_id = ms.material_size_id

      LEFT JOIN supplier s
        ON rm.supplier_id = s.supplier_id

      WHERE DATE_FORMAT(rmi.in_date, '%Y-%m') = ?

      ORDER BY rmi.raw_in_id DESC

      `,
      [month],
    );

    const workbook = new ExcelJS.Workbook();

    const worksheet = workbook.addWorksheet("Raw Material In Report");

    worksheet.columns = [
      {
        header: "ID",
        key: "raw_in_id",
        width: 10,
      },

      {
        header: "Material",
        key: "material_name",
        width: 25,
      },

      {
        header: "Type",
        key: "material_type_name",
        width: 20,
      },

      {
        header: "Size",
        key: "size_name",
        width: 15,
      },

      {
        header: "Supplier",
        key: "supplier_name",
        width: 25,
      },

      {
        header: "Date",
        key: "in_date",
        width: 15,
      },

      {
        header: "Quantity",
        key: "quantity",
        width: 15,
      },

      {
        header: "Unit Price",
        key: "unit_price",
        width: 15,
      },

      {
        header: "Total Price",
        key: "total_price",
        width: 15,
      },

      {
        header: "Invoice No",
        key: "invoice_no",
        width: 20,
      },
    ];

    rows.forEach((row) => {
      worksheet.addRow({
        raw_in_id: row.raw_in_id,

        material_name: row.material_name || "-",

        material_type_name: row.material_type_name || "-",

        size_name: row.size_name || "-",

        supplier_name: row.supplier_name || "-",

        in_date: row.in_date
          ? new Date(row.in_date).toISOString().split("T")[0]
          : "",
        quantity: Number(row.quantity),

        unit_price: Number(row.unit_price),

        total_price: Number(row.total_price),

        invoice_no: row.invoice_no || "-",
      });
    });
    worksheet.getColumn("H").numFmt = "#,##0.00";
    worksheet.getColumn("I").numFmt = "#,##0.00";

    // Header style
    worksheet.getRow(1).font = {
      bold: true,
    };

    // Auto filter
    worksheet.autoFilter = {
      from: "A1",
      to: "J1",
    };

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    res.setHeader(
      "Content-Disposition",
      `attachment; filename=Raw_Material_In_${month}.xlsx`,
    );

    await workbook.xlsx.write(res);

    res.end();
  } catch (error) {
    console.log("Raw Material Export Error:", error);

    res.status(500).json({
      success: false,
      message: "Export failed",
      error: error.message,
    });
  }
};

module.exports = {
  exportMonthlyRawMaterialIn,
};

// ======================================================
module.exports = {
  getRawMaterialIn,
  createRawMaterialIn,
  deleteRawMaterialIn,
  updateRawMaterialIn,
  exportMonthlyRawMaterialIn,
};
