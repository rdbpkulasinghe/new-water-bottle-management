const db = require("../../config/db");

const updateProductionStatus = async (prod_in_id) => {

  const [rows] = await db.query(
    `
    SELECT
      pi.target_quantity,
      pi.production_type,
      pi.filling_id,

      COALESCE(SUM(
        CASE 
          WHEN po.product_type = 1 
          THEN po.out_quantity 
          ELSE 0 
        END
      ),0) AS label_used,

      COALESCE(SUM(
        CASE 
          WHEN po.product_type = 2 
          THEN po.out_quantity 
          ELSE 0 
        END
      ),0) AS bottle_used

    FROM production_in pi

    LEFT JOIN production_out po
      ON pi.prod_in_id = po.prod_in_id
      AND po.is_active = 1

    WHERE pi.prod_in_id = ?

    GROUP BY pi.prod_in_id
    `,
    [prod_in_id]
  );


  if (!rows.length) return;


  const production = rows[0];

  const target = Number(production.target_quantity);

  const labelRemaining =
    target - Number(production.label_used);

  const bottleRemaining =
    target - Number(production.bottle_used);


  let status = "PENDING";


  const hasOutput =
    production.label_used > 0 ||
    production.bottle_used > 0;


  if (hasOutput) {

    if (
      labelRemaining <= 0 &&
      bottleRemaining <= 0
    ) {
      status = "COMPLETED";
    } 
    else {
      status = "IN_PROGRESS";
    }

  }


  await db.query(
    `
    UPDATE production_in
    SET status = ?
    WHERE prod_in_id = ?
    `,
    [
      status,
      prod_in_id
    ]
  );

  if (
  production.production_type === "FILLING" &&
  production.filling_id
) {
  await db.query(
    `
    UPDATE filling
    SET status = ?
    WHERE filling_id = ?
    `,
    [
      status,
      production.filling_id
    ]
  );
}

};



module.exports = updateProductionStatus;