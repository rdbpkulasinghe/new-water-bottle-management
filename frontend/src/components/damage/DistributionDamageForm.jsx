import { useMemo, useState } from "react";
import { createDistributionDamage } from "../../api/damageApi";

export default function DistributionDamageForm({
  records = [],
  onClose,
  reload,
}) {
  const [formData, setFormData] = useState({
    distribution_id: "",
    product_id: "",
    stock_id: "",
    stock_source: "",
    damage_reason: "",
    quantity: "",
    damage_action: "",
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
        const distributionDate = String(record.distribution_date || "").slice(
          0,
          10,
        );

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

        const matchesFrom = !dateFrom || distributionDate >= dateFrom;

        const matchesTo = !dateTo || distributionDate <= dateTo;

        return matchesSearch && matchesFrom && matchesTo;
      })
      .sort((a, b) => {
        const dateA = String(a.distribution_date || "");
        const dateB = String(b.distribution_date || "");

        return (
          dateB.localeCompare(dateA) ||
          Number(b.distribution_id) - Number(a.distribution_id)
        );
      });
  }, [records, search, dateFrom, dateTo]);

  // Selected Distribution
  const selectedDistribution = useMemo(() => {
    return records.find(
      (record) =>
        Number(record.distribution_id) === Number(formData.distribution_id),
    );
  }, [records, formData.distribution_id]);

  // Products in selected Distribution
  const distributionProducts = useMemo(() => {
    const items = selectedDistribution?.items || [];

    const uniqueProducts = new Map();

    items.forEach((item) => {
      if (!uniqueProducts.has(Number(item.product_id))) {
        uniqueProducts.set(Number(item.product_id), item);
      }
    });

    return Array.from(uniqueProducts.values());
  }, [selectedDistribution]);

  const productAllocations = useMemo(() => {
    const items = selectedDistribution?.items || [];

    const selectedItems = items.filter(
      (item) => Number(item.product_id) === Number(formData.product_id),
    );

    return selectedItems.flatMap((item) =>
      (item.allocations || []).map((allocation) => ({
        ...allocation,
        owner_name: item.owner_name,
        stock_source:
          item.owner_type === "COMPANY" ? "main_stock" : "finished_goods_stock",
      })),
    );
  }, [selectedDistribution, formData.product_id]);
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      if (name === "distribution_id") {
        updated.product_id = "";
        updated.stock_id = "";
        updated.stock_source = "";
      }

      if (name === "product_id") {
        updated.stock_id = "";
        updated.stock_source = "";
      }

      if (name === "stock_id" && value) {
        const selected = productAllocations.find(
          (item) => `${item.stock_source}:${item.stock_id}` === value,
        );

        updated.stock_id = selected ? String(selected.stock_id) : "";
        updated.stock_source = selected ? selected.stock_source : "";
      }

      if (name === "stock_id" && !value) {
        updated.stock_id = "";
        updated.stock_source = "";
      }

      return updated;
    });

    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.distribution_id) {
      setError("Please select Distribution.");
      return;
    }

    if (!formData.product_id) {
      setError("Please select Product.");
      return;
    }

    if (!formData.damage_reason) {
      setError("Please select Damage Reason.");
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

    if (!formData.damage_action) {
      setError("Please select Damage Action.");
      return;
    }

    const damageData = {
      distribution_id: Number(formData.distribution_id),
      product_id: Number(formData.product_id),
      stock_id: formData.stock_id ? Number(formData.stock_id) : null,
      stock_source: formData.stock_source || null,
      damage_stage: "Distribution",
      damage_reason: formData.damage_reason,
      quantity: Number(formData.quantity),
      damage_action: Number(formData.damage_action),
      remarks: formData.remarks.trim(),
      material_id: null,
      customer_id: null,
    };

    try {
      setSaving(true);

      const response = await createDistributionDamage(damageData);

      if (response.data.success) {
        alert("Distribution damage recorded successfully!");

        if (reload) await reload();

        onClose();
      } else {
        setError(response.data.message || "Failed to record damage.");
      }
    } catch (err) {
      console.error("DISTRIBUTION DAMAGE ERROR:", err);
      setError(err.response?.data?.message || "Failed to record damage.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center p-4 z-50">
      <div className="bg-white p-6 rounded-xl w-full max-w-[500px] max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-5">Add Distribution Damage</h2>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* DISTRIBUTION SEARCH */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Search Distribution
            </label>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, Customer or Invoice..."
              className="w-full border p-2 rounded"
            />
          </div>

          {/* DATE FILTERS */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">
                From Date
              </label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full border p-2 rounded"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">To Date</label>
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full border p-2 rounded"
              />
            </div>
          </div>

          {/* DISTRIBUTION */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Distribution *
            </label>
            <select
              name="distribution_id"
              value={formData.distribution_id}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option value="">Select Distribution</option>

              {filteredDistributions.map((record) => (
                <option
                  key={record.distribution_id}
                  value={record.distribution_id}
                >
                  #{record.distribution_id} |{" "}
                  {record.customer_name || "Customer"} |{" "}
                  {record.distribution_date
                    ? String(record.distribution_date).slice(0, 10)
                    : ""}{" "}
                  | {record.invoice_number || record.book_invoice_no || ""}
                </option>
              ))}
            </select>

            <p className="text-xs text-gray-500 mt-1">
              {filteredDistributions.length} distributions found
            </p>
          </div>

          {/* PRODUCT */}
          <div>
            <label className="block text-sm font-medium mb-1">Product *</label>
            <select
              name="product_id"
              value={formData.product_id}
              onChange={handleChange}
              disabled={!formData.distribution_id}
              className="w-full border p-2 rounded disabled:bg-gray-100"
            >
              <option value="">Select Product</option>

              {distributionProducts.map((item) => (
                <option key={item.product_id} value={item.product_id}>
                  {item.product_name} {item.size || ""}
                </option>
              ))}
            </select>
          </div>

          {/* BATCH */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Batch (Optional)
            </label>

            <select
              name="stock_id"
              value={
                formData.stock_id && formData.stock_source
                  ? `${formData.stock_source}:${formData.stock_id}`
                  : ""
              }
              onChange={handleChange}
              disabled={!formData.product_id}
              className="w-full border p-2 rounded disabled:bg-gray-100"
            >
              <option value="">FIFO (Oldest Batch First)</option>

              {productAllocations.map((allocation, index) => (
                <option
                  key={`${allocation.stock_source}-${allocation.stock_id}-${index}`}
                  value={`${allocation.stock_source}:${allocation.stock_id}`}
                >
                  {allocation.batch_number || "No Batch"} |{" "}
                  {allocation.owner_name || "Stock"} | Qty:{" "}
                  {allocation.quantity}
                </option>
              ))}
            </select>

            <p className="text-xs text-gray-500 mt-1">
              If batch is unknown, leave FIFO selected.
            </p>
          </div>

          {/* DAMAGE REASON */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Damage Reason *
            </label>
            <select
              name="damage_reason"
              value={formData.damage_reason}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option value="">Select Damage Reason</option>
              <option value="Bottle Broken">Bottle Broken</option>
              <option value="Bottle Leaking">Bottle Leaking</option>
              <option value="Cap Damaged">Cap Damaged</option>
              <option value="Label Damaged">Label Damaged</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* QUANTITY */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Damage Quantity *
            </label>
            <input
              type="number"
              name="quantity"
              min="1"
              step="1"
              value={formData.quantity}
              onChange={handleChange}
              placeholder="Damaged quantity"
              className="w-full border p-2 rounded"
            />
          </div>

          {/* DAMAGE ACTION */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Damage Action *
            </label>
            <select
              name="damage_action"
              value={formData.damage_action}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option value="">Select Action</option>
              <option value="1">Move to Finished Good Stock</option>
              <option value="2">Move to Damage Stock</option>
              <option value="3">Write Off / Dispose</option>
            </select>
          </div>

          {/* REMARKS */}
          <div>
            <label className="block text-sm font-medium mb-1">Remarks</label>
            <textarea
              name="remarks"
              value={formData.remarks}
              onChange={handleChange}
              rows={3}
              className="w-full border p-2 rounded"
              placeholder="Remarks"
            />
          </div>

          <div className="flex justify-end gap-3 mt-4">
            <button
              type="button"
              onClick={onClose}
              className="bg-gray-400 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Damage"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
