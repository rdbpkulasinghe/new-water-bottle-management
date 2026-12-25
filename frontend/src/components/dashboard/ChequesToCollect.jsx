
import { useEffect, useState } from "react";
import { getChequesToCollect } from "../../api/dashboardApi";

export default function ChequesToCollect() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    try {
      const res = await getChequesToCollect();
      setPayments(res.data?.data || []);
    } catch (err) {
      console.error("Cheques To Collect Error:", err);
      setError("Failed to load cheque payments.");
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = payments.reduce(
    (sum, payment) => sum + Number(payment.grand_total || 0),
    0
  );

  const formatDate = (date) => {
    if (!date) return "-";
    const value = String(date).split("T")[0];
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow">
      <h2 className="text-xl font-bold text-gray-800">
        Cheques to Collect
      </h2>
      <p className="text-sm text-gray-500 mb-4">
        Cheque payments due today
      </p>

      <div className="grid grid-cols-2 gap-4 mb-5">
        <div className="bg-blue-50 p-4 rounded-lg">
          <p className="text-sm text-gray-500">Pending</p>
          <h3 className="text-2xl font-bold">
            {payments.length}
          </h3>
        </div>

        <div className="bg-green-50 p-4 rounded-lg">
          <p className="text-sm text-gray-500">Total Amount</p>
          <h3 className="text-xl font-bold">
            Rs. {totalAmount.toLocaleString()}
          </h3>
        </div>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading...</p>
      ) : error ? (
        <p className="text-red-500">{error}</p>
      ) : payments.length === 0 ? (
        <p className="text-gray-500 text-center py-5">
          No Cheques Due Today
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-600">
              <tr>
                <th className="p-3">Invoice</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Cheque No</th>
                <th className="p-3">Due Date</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>

            <tbody>
              {payments.map((payment) => (
                <tr key={payment.payment_id} className="border-b">
                  <td className="p-3">{payment.invoice_number || "-"}</td>
                  <td className="p-3">{payment.customer_name || "-"}</td>
                  <td className="p-3">{payment.cheque_no || "-"}</td>
                  <td className="p-3">{formatDate(payment.cheque_due_date)}</td>
                  <td className="p-3">
                    Rs. {Number(payment.grand_total || 0).toLocaleString()}
                  </td>
                  <td className="p-3">
                    <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded">
                      {payment.payment_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
