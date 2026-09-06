const db = require("../config/db");
const updateProductionStatus = require("./utils/updateProductionStatus");
const ExcelJS = require("exceljs");

// ======================================================
// GET ALL PRODUCTION OUT
// ======================================================
const getProductionOut = async (req, res) => {
  try {
    const [rows] = await db.query(`
      
      SELECT

        po.prod_out_id,
        po.prod_in_id,
        po.product_id,

        p.size,

        po.product_type,
        po.out_quantity,
        po.out_date,
        po.remarks,
        po.created_at,

        pi.target_quantity,


        CASE
          WHEN po.product_type = 1 THEN 'Label'
          WHEN po.product_type = 2 THEN 'Bottle'
        END AS product_type_name,



        (
          SELECT COALESCE(SUM(out_quantity),0)

          FROM production_out

          WHERE prod_in_id = po.prod_in_id

          AND product_type = po.product_type

          AND is_active = 1

        ) AS used_quantity,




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

          pi.target_quantity

          -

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

      LEFT JOIN products p
  ON po.product_id = p.product_id



      WHERE po.is_active = 1


      ORDER BY po.prod_out_id DESC


    `);

    res.json(rows);
  } catch (error) {
    console.log(error);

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
      out_date,
      remarks,
      label_material_id,
      customer_id,
    } = req.body;

    // GET PRODUCTION DATA

    const [production] = await connection.query(
      `
    SELECT 
    product_id,
    target_quantity

    FROM production_in

    WHERE prod_in_id=?

    `,

      [prod_in_id],
    );

    if (production.length === 0) {
      throw new Error("Production IN not found");
    }

    const product_id = production[0].product_id;

    const target = Number(production[0].target_quantity);

    // CHECK LIMIT

    const [used] = await connection.query(
      `
    SELECT COALESCE(SUM(out_quantity),0) usedQty

    FROM production_out

    WHERE prod_in_id=?

    AND product_type=?

    AND is_active=1

    `,

      [prod_in_id, product_type],
    );

    const usedQty = Number(used[0].usedQty);

    if (usedQty + Number(out_quantity) > target) {
      throw new Error(`Quantity exceeded. Remaining ${target - usedQty}`);
    }

    // INSERT

    await connection.query(
      `
    INSERT INTO production_out
(
  prod_in_id,
  product_id,
  product_type,
  out_quantity,
  out_date,
  remarks,
  label_material_id,
  customer_id,
  is_active
)

VALUES(?,?,?,?,?,?,?,?,1)

    `,

      [
        prod_in_id,
        product_id,
        product_type,
        out_quantity,
        out_date,
        remarks,
        label_material_id || null,
        customer_id || null,
      ],
    );

    // LABEL STOCK PROCESS

    // LABEL STOCK PROCESS

    if (Number(product_type) === 1) {
      // GET LABEL STOCK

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

      let qty = Number(out_quantity);

      // DEDUCT FIFO STOCK

      for (const row of stock) {
        if (qty <= 0) break;

        const deduct = Math.min(qty, Number(row.current_balance));

        await connection.query(
          `
      UPDATE raw_material_stock

      SET 
      current_balance = current_balance - ?,
      total_issue_qty = total_issue_qty + ?

      WHERE stock_id=?
      `,
          [deduct, deduct, row.stock_id],
        );

        qty -= deduct;
      }

      if (qty > 0) {
        throw new Error("Not enough label raw material stock");
      }

      // SAVE FINISHED GOODS STOCK

      const [fg] = await connection.query(
        `
    SELECT *

    FROM finished_goods_stock

    WHERE product_id=?

    AND label_material_id=?

    AND (
       (? IS NULL AND customer_id IS NULL)
       OR customer_id=?
    )

    `,
        [
          product_id,
          label_material_id,
          customer_id || null,
          customer_id || null,
        ],
      );

      if (fg.length === 0) {
        await connection.query(
          `
      INSERT INTO finished_goods_stock
      (
        product_id,
        label_material_id,
        customer_id,
        out_quantity,
        current_balance
      )

      VALUES(?,?,?,?,?)
      `,
          [
            product_id,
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

      WHERE stock_id=?

      `,
          [out_quantity, out_quantity, fg[0].stock_id],
        );
      }
    }

    await connection.commit();

    await updateProductionStatus(prod_in_id);

    res.json({
      success: true,

      message: "Production Out created",
    });
  } catch (error) {
    await connection.rollback();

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

    const { prod_in_id, product_type, out_quantity, out_date, remarks } =
      req.body;

    // OLD DATA

    const [oldRows] = await connection.query(
      `
SELECT *

FROM production_out

WHERE prod_out_id=?

AND is_active=1

`,

      [id],
    );

    if (oldRows.length === 0) {
      throw new Error("Record not found");
    }

    const old = oldRows[0];

    // GET NEW PRODUCT

    const [prod] = await connection.query(
      `
SELECT product_id,target_quantity

FROM production_in

WHERE prod_in_id=?

`,

      [prod_in_id],
    );

    const product_id = prod[0].product_id;

    // ================================
    // REMOVE OLD LABEL STOCK
    // ================================

    if (Number(old.product_type) === 1) {
      await connection.query(
        `
UPDATE finished_goods_stock

SET

out_quantity =
out_quantity - ?,


current_balance =
current_balance - ?


WHERE product_id=?

`,

        [old.out_quantity, old.out_quantity, old.product_id],
      );
    }

    // ================================
    // UPDATE RECORD
    // ================================

    await connection.query(
      `
UPDATE production_out

SET

prod_in_id=?,

product_id=?,

product_type=?,

out_quantity=?,

out_date=?,

remarks=?

WHERE prod_out_id=?

`,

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

    // ================================
    // ADD NEW LABEL STOCK
    // ================================

    if (Number(product_type) === 1) {
      const [stock] = await connection.query(
        `
SELECT *

FROM finished_goods_stock

WHERE product_id=?

`,

        [product_id],
      );

      if (stock.length === 0) {
        await connection.query(
          `
INSERT INTO finished_goods_stock

(product_id,out_quantity,current_balance)

VALUES(?,?,?)

`,

          [product_id, out_quantity, out_quantity],
        );
      } else {
        await connection.query(
          `
UPDATE finished_goods_stock

SET

out_quantity =
out_quantity + ?,


current_balance =
current_balance + ?

WHERE product_id=?

`,

          [out_quantity, out_quantity, product_id],
        );
      }
    }

    await connection.commit();

    await updateProductionStatus(prod_in_id);

    res.json({
      success: true,

      message: "Updated successfully",
    });
  } catch (error) {
    await connection.rollback();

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

    // GET CURRENT RECORD

    const [rows] = await connection.query(
      `
      SELECT *

      FROM production_out

      WHERE prod_out_id=?

      AND is_active=1

      `,

      [id],
    );

    if (rows.length === 0) {
      throw new Error("Production out not found");
    }

    const current = rows[0];

    // REMOVE FINISHED STOCK ONLY LABEL

    if (Number(current.product_type) === 1) {
      await connection.query(
        `
        UPDATE finished_goods_stock

        SET

        out_quantity =
        out_quantity - ?,


        current_balance =
        current_balance - ?


        WHERE product_id=?

        `,

        [current.out_quantity, current.out_quantity, current.product_id],
      );
    }

    // SOFT DELETE

    await connection.query(
      `
      UPDATE production_out

      SET is_active=0

      WHERE prod_out_id=?

      `,

      [id],
    );

    await connection.commit();

    await updateProductionStatus(current.prod_in_id);

    res.json({
      success: true,

      message: "Deleted successfully",
    });
  } catch (error) {
    await connection.rollback();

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
          SELECT COALESCE(SUM(out_quantity),0)

          FROM production_out

          WHERE prod_in_id = po.prod_in_id

          AND product_type = po.product_type

          AND is_active = 1

        ) AS used_quantity,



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

            pi.target_quantity

            -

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



      LEFT JOIN products p

      ON po.product_id = p.product_id



      WHERE po.is_active = 1


      AND DATE_FORMAT(po.out_date, '%Y-%m') = ?


      ORDER BY po.out_date DESC

      `,
      [month],
    );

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

    rows.forEach((row) => {
      worksheet.addRow({
        prod_out_id: row.prod_out_id,

        prod_in_id: row.prod_in_id,

        product_id: row.product_id,

        product_name: row.product_name,

        size: row.size,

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
