// 👉 Central invoice template builder (REUSABLE)

export const buildInvoiceData = (record) => {
  const items = record.items || [];

  const rows = items.map((i) => [
    `${i.product_name} (${i.size || "-"})`,
    i.quantity,
    i.unit_price,
    (i.quantity * i.unit_price).toFixed(2),
  ]);

  const total = items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0);

  return { rows, total };
};
