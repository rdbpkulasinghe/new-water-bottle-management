
import { useEffect, useState } from "react";
import { getCreditToCollect } from "../../api/dashboardApi";

export default function CreditToCollect() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadPayments = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getCreditToCollect();

      setPayments(res.data?.data || []);
    } catch (err) {
      console.error("Credit To Collect Error:", err);
      setError("Failed to load credit collections");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayments();
  }, []);

  const totalAmount = payments.reduce(
    (total, payment) =>
      total + Number(payment.grand_total || 0),
    0
  );

  return (
    <div className="bg-white rounded-xl shadow p-5">

      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">

        <div>
          <h2 className="text-xl font-bold text-gray-800">
            Credit to Collect
          </h2>

          <p className="text-sm text-gray-500 mt-1">
            Credit payments due today
          </p>
        </div>

        <div className="flex gap-3 items-center">

          <div className="bg-blue-50 px-4 py-2 rounded-lg">
            <p className="text-xs text-blue-600">
              Pending
            </p>

            <p className="text-xl font-bold text-blue-700">
              {payments.length}
            </p>
          </div>

          <div className="bg-gray-50 px-4 py-2 rounded-lg">
            <p className="text-xs text-gray-500">
              Total Amount
            </p>

            <p className="text-lg font-bold text-gray-800">
              Rs. {totalAmount.toLocaleString()}
            </p>
          </div>

        </div>
      </div>

      {/* LOADING */}
      {loading ? (
        <div className="text-center py-8 text-gray-500">
          Loading credit collections...
        </div>
      ) : error ? (
        <div className="text-center py-8 text-red-500">
          {error}
          <button
            onClick={loadPayments}
            className="block mx-auto mt-2 text-blue-600 font-medium"
          >
            Try Again
          </button>
        </div>
      ) : payments.length === 0 ? (

        <div className="text-center py-10 bg-gray-50 rounded-lg">
          <p className="text-gray-600 font-medium">
            No Credit Payments Due Today
          </p>

          <p className="text-sm text-gray-400 mt-1">
            There are no pending credit collections for today.
          </p>
        </div>

      ) : (

        <div className="overflow-x-auto">

          <table className="w-full text-sm text-left">

            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="p-3">Invoice</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Due Date</th>
                <th className="p-3 text-right">Amount</th>
                <th className="p-3 text-center">Status</th>
              </tr>
            </thead>

            <tbody>
              {payments.map((payment) => (
                <tr
                  key={payment.payment_id}
                  className="border-b hover:bg-gray-50"
                >

                  <td className="p-3 font-medium text-gray-800">
                    {payment.invoice_number || "-"}
                  </td>

                  <td className="p-3 text-gray-700">
                    {payment.customer_name || "-"}
                  </td>

                  <td className="p-3 text-gray-600">
                    {payment.credit_due_date
                      ? new Date(
                          payment.credit_due_date
                        ).toLocaleDateString("en-GB")
                      : "-"}
                  </td>

                  <td className="p-3 text-right font-semibold text-gray-800">
                    Rs. {Number(
                      payment.grand_total || 0
                    ).toLocaleString()}
                  </td>

                  <td className="p-3 text-center">
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-yellow-100 text-yellow-700">
                      Pending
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
