
export default function OperatorPaymentTable({ payments, onEdit }) {
  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "UTC",
    });
  };

  return (
    <div className="bg-white rounded-xl shadow overflow-x-auto">
      <table className="w-full">
        <thead className="bg-blue-50">
          <tr>
            <th className="p-3 text-left">Invoice</th>
            <th className="p-3 text-left">Customer</th>
            <th className="p-3 text-left">Amount</th>
            <th className="p-3 text-left">Status</th>
            <th className="p-3 text-left">Method</th>
            <th className="p-3 text-left">Cheque No</th>
            <th className="p-3 text-left">Cheque Received</th>
            <th className="p-3 text-left">Cheque Due</th>
            <th className="p-3 text-left">Credit Due</th>
            <th className="p-3 text-left">Remark</th>
            <th className="p-3 text-left">Action</th>
          </tr>
        </thead>

        <tbody>
          {payments.length === 0 ? (
            <tr>
              <td colSpan="11" className="p-6 text-center text-gray-500">
                No payments found
              </td>
            </tr>
          ) : (
            payments.map((p) => (
              <tr key={p.payment_id} className="border-b hover:bg-gray-50">
                <td className="p-3">
                  <div className="font-semibold">
                    {p.book_invoice_no || "-"}
                  </div>
                  <div className="text-xs text-gray-500">
                    {p.invoice_number || "-"}
                  </div>
                </td>

                <td className="p-3">{p.customer_name || "-"}</td>

                <td className="p-3 font-semibold">
                  {Number(p.amount || 0).toFixed(2)}
                </td>

                <td className="p-3">
                  <span
                    className={
                      p.payment_status === "PAID"
                        ? "bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm"
                        : "bg-yellow-100 text-yellow-700 px-3 py-1 rounded-full text-sm"
                    }
                  >
                    {p.payment_status || "-"}
                  </span>
                </td>

                <td className="p-3">{p.payment_method || "-"}</td>

                <td className="p-3">
                  {p.payment_method === "CHEQUE" ? p.cheque_no || "-" : "-"}
                </td>

                <td className="p-3">
                  {p.payment_method === "CHEQUE"
                    ? formatDate(p.cheque_date)
                    : "-"}
                </td>

                <td className="p-3">
                  {p.payment_method === "CHEQUE"
                    ? formatDate(p.cheque_due_date)
                    : "-"}
                </td>

                <td className="p-3">
                  {p.payment_method === "CREDIT"
                    ? formatDate(p.credit_due_date)
                    : "-"}
                </td>

                <td className="p-3">{p.remarks || "-"}</td>

                <td className="p-3">
                  <button
                    onClick={() => onEdit(p)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
