
import { useEffect, useState } from "react";
import {
  getLorryCreditToCollect,
  getLorryChequesToCollect,
  getLorryOverduePayments,
} from "../../api/dashboardApi";

export default function LorryCollectionReminders({ lorryId }) {
  const [credit, setCredit] = useState([]);
  const [cheques, setCheques] = useState([]);
  const [overdue, setOverdue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!lorryId) return;

    const loadReminders = async () => {
      try {
        setLoading(true);
        setError("");

        const [creditRes, chequeRes, overdueRes] = await Promise.all([
          getLorryCreditToCollect(lorryId),
          getLorryChequesToCollect(lorryId),
          getLorryOverduePayments(lorryId),
        ]);

        setCredit(creditRes.data?.data || []);
        setCheques(chequeRes.data?.data || []);
        setOverdue(overdueRes.data?.data || []);
      } catch (err) {
        console.error("Lorry Collection Reminders Error:", err);
        setError("Unable to load collection reminders.");
      } finally {
        setLoading(false);
      }
    };

    loadReminders();
  }, [lorryId]);

  const getTotal = (items) =>
    items.reduce(
      (sum, item) => sum + Number(item.grand_total || 0),
      0
    );

  const formatAmount = (amount) =>
    `Rs. ${Number(amount || 0).toLocaleString("en-LK")}`;

  const formatDate = (date) => {
    if (!date) return "-";
    const value = String(date).split("T")[0];
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
  };

  const allPayments = [
    ...credit.map((p) => ({ ...p, type: "CREDIT" })),
    ...cheques.map((p) => ({ ...p, type: "CHEQUE" })),
    ...overdue.map((p) => ({ ...p, type: "OVERDUE" })),
  ];

  const cards = [
    {
      title: "Credit to Collect",
      count: credit.length,
      amount: getTotal(credit),
      color: "blue",
      icon: "💰",
    },
    {
      title: "Cheques to Collect",
      count: cheques.length,
      amount: getTotal(cheques),
      color: "green",
      icon: "🧾",
    },
    {
      title: "Overdue Payments",
      count: overdue.length,
      amount: getTotal(overdue),
      color: "red",
      icon: "⚠️",
    },
  ];

  const cardColors = {
    blue: "bg-blue-50 border-blue-200 text-blue-700",
    green: "bg-green-50 border-green-200 text-green-700",
    red: "bg-red-50 border-red-200 text-red-700",
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5 space-y-5">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800">
          Collection Reminders
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Track today's collections and overdue payments
        </p>
      </div>

      {loading ? (
        <p className="text-gray-500 py-5 text-center">
          Loading collection reminders...
        </p>
      ) : error ? (
        <p className="text-red-600 py-5 text-center">{error}</p>
      ) : (
        <>
          {/* SUMMARY CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
            {cards.map((card) => (
              <div
                key={card.title}
                className={`border rounded-xl p-4 ${cardColors[card.color]}`}
              >
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-sm sm:text-base">
                    {card.title}
                  </p>
                  <span className="text-2xl">{card.icon}</span>
                </div>

                <div className="flex items-end justify-between mt-4">
                  <div>
                    <p className="text-xs opacity-75">Pending Count</p>
                    <p className="text-2xl font-bold">{card.count}</p>
                  </div>

                  <div className="text-right">
                    <p className="text-xs opacity-75">Total Amount</p>
                    <p className="text-lg sm:text-xl font-bold">
                      {formatAmount(card.amount)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* PAYMENTS TABLE */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-gray-800">
                Payments to Follow Up
              </h3>
              <span className="text-xs text-gray-500">
                {allPayments.length} Records
              </span>
            </div>

            {allPayments.length === 0 ? (
              <p className="text-center text-gray-500 py-8 bg-gray-50 rounded-lg">
                No payments to follow up.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="w-full min-w-[750px] text-sm text-left">
                  <thead className="bg-gray-50 text-gray-600">
                    <tr>
                      <th className="p-3">Invoice</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Due Date</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {allPayments.map((payment, index) => {
                      const isOverdue = payment.type === "OVERDUE";

                      const dueDate =
                        payment.due_date ||
                        payment.credit_due_date ||
                        payment.cheque_due_date;

                      return (
                        <tr
                          key={`${payment.payment_id}-${payment.type}-${index}`}
                          className="border-t hover:bg-gray-50"
                        >
                          <td className="p-3 font-medium text-gray-800">
                            {payment.invoice_number || "-"}
                          </td>

                          <td className="p-3">
                            {payment.customer_name || "-"}
                          </td>

                          <td className="p-3">
                            <span
                              className={`px-2 py-1 rounded text-xs font-semibold ${
                                isOverdue
                                  ? "bg-red-100 text-red-700"
                                  : payment.type === "CREDIT"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-green-100 text-green-700"
                              }`}
                            >
                              {payment.type}
                            </span>
                          </td>

                          <td className="p-3 whitespace-nowrap">
                            {formatDate(dueDate)}
                          </td>

                          <td className="p-3 whitespace-nowrap font-semibold">
                            {formatAmount(payment.grand_total)}
                          </td>

                          <td className="p-3">
                            <span
                              className={`px-2 py-1 rounded text-xs ${
                                isOverdue
                                  ? "bg-red-100 text-red-700"
                                  : "bg-yellow-100 text-yellow-700"
                              }`}
                            >
                              {payment.payment_status || "PENDING"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
