import { useMemo, useState } from "react";
import { createLorryShopReturn } from "../../api/lorryApi";

export default function ShopReturnForm({
  records = [],
  userId,
  onClose,
  reload,
}) {
  const [formData, setFormData] = useState({
    distribution_id: "",
    distribution_item_id: "",
    return_type: "GOOD",
    quantity: "",
    remarks: "",
  });

  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const filteredDistributions = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return [...records]
      .filter((record) => {
        const date = String(record.distribution_date || "").slice(0, 10);

        const matchesSearch =
          !searchValue ||
          String(record.distribution_id || "")
            .toLowerCase()
            .includes(searchValue) ||
          String(record.customer_name || "")
            .toLowerCase()
            .includes(searchValue) ||
          String(record.invoice_number || "")
            .toLowerCase()
            .includes(searchValue) ||
          String(record.book_invoice_no || "")
            .toLowerCase()
            .includes(searchValue);

        return (
          matchesSearch &&
          (!dateFrom || date >= dateFrom) &&
          (!dateTo || date <= dateTo)
        );
      })
      .sort((a, b) =>
        String(b.distribution_date || "").localeCompare(
          String(a.distribution_date || ""),
        ),
      );
  }, [records, search, dateFrom, dateTo]);

  const selectedDistribution = useMemo(
    () =>
      records.find(
        (record) =>
          Number(record.distribution_id) === Number(formData.distribution_id),
      ),
    [records, formData.distribution_id],
  );

  const availableItems = useMemo(() => {
    return (selectedDistribution?.items || []).filter(
      (item) => item.lorry_stock_id && item.id,
    );
  }, [selectedDistribution]);

  const selectedItem = useMemo(
    () =>
      availableItems.find(
        (item) => Number(item.id) === Number(formData.distribution_item_id),
      ),
    [availableItems, formData.distribution_item_id],
  );

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      if (name === "distribution_id") {
        updated.distribution_item_id = "";
        updated.quantity = "";
      }

      if (name === "distribution_item_id") {
        updated.quantity = "";
      }

      return updated;
    });

    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!userId) {
      setError("Operator user not found.");
      return;
    }

    if (!formData.distribution_id) {
      setError("Please select Distribution.");
      return;
    }

    if (!formData.distribution_item_id) {
      setError("Please select Product.");
      return;
    }

    if (
      !formData.quantity ||
      !Number.isInteger(Number(formData.quantity)) ||
      Number(formData.quantity) <= 0
    ) {
      setError("Quantity must be a positive whole number.");
      return;
    }

    try {
      setSaving(true);

      const response = await createLorryShopReturn({
        user_id: Number(userId),
        distribution_id: Number(formData.distribution_id),
        distribution_item_id: Number(formData.distribution_item_id),
        return_type: formData.return_type,
        quantity: Number(formData.quantity),
        return_reason: formData.return_reason,
        remarks: formData.remarks.trim(),
      });

      alert(response.data.message || "Shop return saved successfully.");

      if (reload) await reload();

      onClose();
    } catch (err) {
      console.error("SHOP RETURN ERROR:", err);
      setError(err.response?.data?.message || "Failed to save shop return.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-[550px] max-h-[90vh] overflow-y-auto rounded-xl bg-white p-6">
        <h2 className="mb-5 text-xl font-bold">Add Shop Return</h2>

        {error && (
          <div className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">
              Search Distribution
            </label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, Customer or Invoice..."
              className="w-full rounded border p-2"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-sm font-medium">
                From Date
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full rounded border p-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">To Date</label>
              <input
                type="date"
                min={dateFrom || undefined}
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full rounded border p-2"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Distribution *
            </label>
            <select
              name="distribution_id"
              value={formData.distribution_id}
              onChange={handleChange}
              className="w-full rounded border p-2"
            >
              <option value="">Select Distribution</option>
              {filteredDistributions.map((record) => (
                <option
                  key={record.distribution_id}
                  value={record.distribution_id}
                >
                  #{record.distribution_id} |{" "}
                  {record.customer_name || "Customer"} |{" "}
                  {String(record.distribution_date || "").slice(0, 10)} |{" "}
                  {record.invoice_number || record.book_invoice_no || ""}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">
              {filteredDistributions.length} distributions found
            </p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Product *</label>
            <select
              name="distribution_item_id"
              value={formData.distribution_item_id}
              onChange={handleChange}
              disabled={!formData.distribution_id}
              className="w-full rounded border p-2 disabled:bg-gray-100"
            >
              <option value="">Select Product</option>
              {availableItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.product_name} {item.size || ""} | Batch:{" "}
                  {item.batch_number || "N/A"} | Distributed: {item.quantity}
                </option>
              ))}
            </select>
          </div>

          {selectedItem && (
            <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
              <p>Product: {selectedItem.product_name}</p>
              <p>Batch: {selectedItem.batch_number || "N/A"}</p>
              <p>Distributed Quantity: {selectedItem.quantity}</p>
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium">
              Return Type *
            </label>
            <select
              name="return_type"
              value={formData.return_type}
              onChange={handleChange}
              className="w-full rounded border p-2"
            >
              <option value="GOOD">Good Bottle</option>
              <option value="DAMAGED">Damaged Bottle</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Return Quantity *
            </label>
            <input
              type="number"
              name="quantity"
              min="1"
              step="1"
              value={formData.quantity}
              onChange={handleChange}
              placeholder="Enter return quantity"
              className="w-full rounded border p-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Return Reason *
            </label>

            <select
              name="return_reason"
              value={formData.return_reason || ""}
              onChange={handleChange}
              className="w-full rounded border p-2"
              required
            >
              <option value="">Select Reason</option>
              <option value="EMPTY_BOTTLE">Empty Bottle</option>
              <option value="CUSTOMER_REJECTED">Customer Rejected</option>
              <option value="DAMAGED_BOTTLE">Damaged Bottle</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Remarks</label>
            <textarea
              name="remarks"
              value={formData.remarks}
              onChange={handleChange}
              rows={3}
              placeholder="Enter remarks..."
              className="w-full rounded border p-2"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded bg-gray-400 px-4 py-2 text-white"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Return"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
