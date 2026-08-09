import DistributionInvoicePDF from "./DistributionInvoicePDF";

export default function DistributionTable({
  records,
  handleDelete,
  setEditing,
  setIsOpen,
}) {
  // =========================
  // DOWNLOAD PDF
  // =========================

  const formatDate = (date) => {
    const d = new Date(date);

    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-6">
      {records.map((r) => (
        <div
          key={r.distribution_id}
          className="bg-white rounded-lg shadow border"
        >
          {/* HEADER */}
          <div className="flex justify-between items-center p-4 border-b">
            <div>
              <h2 className="text-lg font-bold">
                Distribution #{r.distribution_id}
              </h2>

              <p className="text-gray-600">Customer : {r.customer_name}</p>

              <p className="text-gray-600">
                Date : {formatDate(r.distribution_date)}
              </p>

              <p className="text-sm text-blue-700 font-medium">
                Invoice : {r.invoice_number || "PENDING"}
              </p>
              <p className="text-sm text-blue-700 font-medium">
                Book Invoice : {r.book_invoice_no || "-"}
              </p>
            </div>

            <div className="flex gap-2">
              <DistributionInvoicePDF record={r} />

              <button
                onClick={() => {
                  setEditing({
                    distribution_id: r.distribution_id,

                    customer_id: r.customer_id,

                    distribution_date: r.distribution_date,

                    book_invoice_no: r.book_invoice_no,

                    remarks: r.remarks,
                    items: r.items.map((item) => ({
                      product_id: item.product_id,

                      customer_id: item.customer_id || null,

                      owner_type: item.owner_type,

                      quantity: item.quantity,

                      unit_price: item.unit_price,
                    })),
                  });

                  setIsOpen(true);
                }}
                className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-2 rounded"
              >
                Edit
              </button>

              <button
                onClick={() => handleDelete(r.distribution_id)}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded"
              >
                Delete
              </button>
            </div>
          </div>

          {/* ITEMS TABLE */}
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="border p-2 text-left">Product</th>
                <th className="border p-2 text-center">Qty</th>
                <th className="border p-2 text-center">Unit Price</th>
                <th className="border p-2 text-center">Total</th>
              </tr>
            </thead>

            <tbody>
              {r.items.map((item, index) => (
                <tr key={index}>
                  <td className="border p-2">
                    <div className="font-medium">{item.product_name}</div>

                    <div className="text-xs text-gray-500">
                      Size : {item.size}
                    </div>
                  </td>

                  <td className="border text-center">{item.quantity}</td>

                  <td className="border text-center">
                    Rs. {Number(item.unit_price).toFixed(2)}
                  </td>

                  <td className="border text-center font-medium">
                    Rs. {(item.quantity * item.unit_price).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* GRAND TOTAL */}
          <div className="flex justify-end p-4 border-t">
            <div className="text-lg font-bold">
              Grand Total : Rs. {r.total.toFixed(2)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
