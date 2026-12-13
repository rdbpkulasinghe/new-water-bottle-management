export default function InvoiceModal({ isOpen, setIsOpen, record }) {
  if (!isOpen || !record) return null;

  const total = record.items.reduce(
    (sum, i) => sum + i.quantity * i.unit_price,
    0,
  );

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center">
      <div className="bg-white w-[700px] p-5 rounded">
        {/* ✅ SAFE INVOICE NUMBER */}
        <h2 className="text-xl font-bold mb-3">
          Invoice #{record.invoice_number || "PENDING"}
        </h2>

        <p>
          <b>Customer:</b> {record.customer_name}
        </p>
        <p>
          <b>Date:</b> {record.distribution_date}
        </p>

        <table className="w-full mt-3 border">
          <thead>
            <tr className="bg-gray-100">
              <th>Product</th>
              <th>Batch No</th>
              <th>Qty</th>
              <th>Price</th>
              <th>Total</th>
            </tr>
          </thead>

          <tbody>
            {record.items.map((i, index) => (
              <tr key={index}>
                <td>{i.product_name}</td>
                <td>{i.batch_number || "-"}</td>
                <td>{i.quantity}</td>
                <td>{i.unit_price}</td>
                <td>{(i.quantity * i.unit_price).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* TOTAL */}
        <div className="text-right mt-3 font-bold">
          Grand Total: {total.toFixed(2)}
        </div>

        {/* CLOSE */}
        <div className="flex justify-end mt-4">
          <button
            onClick={() => setIsOpen(false)}
            className="bg-gray-500 text-white px-3 py-1 rounded"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
