import { useState } from "react";
import { updateMyLorryPayment } from "../../api/lorryApi";

export default function OperatorEditPayment({
  setIsOpen,
  refresh,
  payment,
  userId,
}) {
  const [form, setForm] = useState({
    payment_status: payment.payment_status,
    payment_method: payment.payment_method,
    cheque_no: payment.cheque_no || "",

    cheque_date: payment.cheque_date
      ? String(payment.cheque_date).slice(0, 10)
      : "",

    cheque_due_date: payment.cheque_due_date
      ? String(payment.cheque_due_date).slice(0, 10)
      : "",

    credit_due_date: payment.credit_due_date
      ? String(payment.credit_due_date).slice(0, 10)
      : "",

    remarks: payment.remarks || "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const change = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const submit = async (e) => {
    e.preventDefault();

    if (
      form.payment_method === "CHEQUE" &&
      (!form.cheque_no || !form.cheque_date || !form.cheque_due_date)
    ) {
      setError("Cheque number, received date and due date required");
      return;
    }

    if (form.payment_method === "CREDIT" && !form.credit_due_date) {
      setError("Credit due date required");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await updateMyLorryPayment(payment.payment_id, {
        ...form,
        user_id: userId,
      });

      await refresh();
      setIsOpen(false);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Payment update failed",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white w-[450px] max-w-[95%] rounded-2xl shadow-xl p-6">
        <h2 className="text-2xl font-bold mb-5">Update Payment</h2>

        <div className="bg-blue-50 rounded-lg p-4 mb-5">
          <p>
            Invoice: <b>{payment.invoice_number || "-"}</b>
          </p>
          <p>
            Customer: <b>{payment.customer_name}</b>
          </p>
          <p>
            Amount: <b>Rs. {Number(payment.amount || 0).toFixed(2)}</b>
          </p>
        </div>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
            {error}
          </div>
        )}

        <form onSubmit={submit}>
          <label className="text-sm">Payment Method</label>
          <select
            name="payment_method"
            value={form.payment_method}
            onChange={change}
            className="w-full border p-2 rounded mb-4"
          >
            <option value="CASH">Cash</option>
            <option value="BANK">Bank</option>
            <option value="CHEQUE">Cheque</option>
            <option value="CREDIT">Credit</option>
          </select>

          {form.payment_method === "CHEQUE" && (
            <div className="space-y-3 mb-4">
              <input
                name="cheque_no"
                placeholder="Cheque Number"
                value={form.cheque_no}
                onChange={change}
                className="w-full border p-2 rounded"
              />

              <label>Cheque Received Date</label>
              <input
                type="date"
                name="cheque_date"
                value={form.cheque_date}
                onChange={change}
                className="w-full border p-2 rounded"
              />

              <label>Cheque Due Date</label>
              <input
                type="date"
                name="cheque_due_date"
                value={form.cheque_due_date}
                onChange={change}
                className="w-full border p-2 rounded"
              />
            </div>
          )}

          {form.payment_method === "CREDIT" && (
            <div className="mb-4">
              <label>Credit Due Date</label>
              <input
                type="date"
                name="credit_due_date"
                value={form.credit_due_date}
                onChange={change}
                className="w-full border p-2 rounded"
              />
            </div>
          )}

          <label className="text-sm">Status</label>
          <select
            name="payment_status"
            value={form.payment_status}
            onChange={change}
            className="w-full border p-2 rounded mb-4"
          >
            <option value="PENDING">Pending</option>
            <option value="PAID">Paid</option>
          </select>

          <textarea
            name="remarks"
            placeholder="Remarks"
            value={form.remarks}
            onChange={change}
            className="w-full border p-2 rounded mb-4"
          />

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-4 py-2 bg-gray-300 rounded"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-blue-700 text-white rounded disabled:opacity-50"
            >
              {loading ? "Saving..." : "Save Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
