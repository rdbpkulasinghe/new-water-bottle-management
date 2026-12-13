import React, { useEffect, useState } from "react";
import {
  getLorries,
  getAvailableLoadingStock,
  saveLorryLoading,
} from "../../api/lorryApi";

export default function LorryLoadingForm({ onClose }) {
  const [lorries, setLorries] = useState([]);
  const [lorryId, setLorryId] = useState("");
  const [items, setItems] = useState([
    {
      owner_type: "",
      filling_id: "",
      size: "",
      source_stock_id: "",
      batch_number: "",
      quantity: "",
    },
  ]);
  const [stockOptions, setStockOptions] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadLorries = async () => {
      try {
        const res = await getLorries();
        setLorries(res.data || []);
      } catch (err) {
        console.log("Lorry loading error:", err);
      }
    };

    loadLorries();
  }, []);

  const addRow = () => {
    const newIndex = items.length;

    setItems((prev) => [
      ...prev,
      {
        owner_type: "",
        filling_id: "",
        size: "",
        source_stock_id: "",
        batch_number: "",
        quantity: "",
      },
    ]);

    setStockOptions((prev) => ({ ...prev, [newIndex]: [] }));
  };

  const updateItem = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)),
    );
  };

  const handleOwnerChange = async (index, ownerType) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              owner_type: ownerType,
              filling_id: "",
              size: "",
              source_stock_id: "",
              batch_number: "",
              quantity: "",
            }
          : item,
      ),
    );

    setStockOptions((prev) => ({ ...prev, [index]: [] }));

    if (!ownerType) return;

    try {
      const res = await getAvailableLoadingStock(ownerType);

      setStockOptions((prev) => ({
        ...prev,
        [index]: Array.isArray(res.data) ? res.data : [],
      }));
    } catch (err) {
      console.error("Stock loading error:", err);
      alert("Unable to load stock");
    }
  };

  const getSizes = (index) => {
    const stock = stockOptions[index] || [];

    return [...new Set(stock.map((row) => row.size).filter(Boolean))];
  };

  const getBatches = (index, item) => {
    return (stockOptions[index] || []).filter(
      (stock) =>
        String(stock.size) === String(item.size) &&
        (item.owner_type !== "FILLING" ||
          String(stock.filling_id) === String(item.filling_id)),
    );
  };

  const handleSizeChange = (index, value) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              size: value,
              source_stock_id: "",
              batch_number: "",
              quantity: "",
            }
          : item,
      ),
    );
  };

  const handleBatchChange = (index, sourceStockId) => {
    const selectedStock = (stockOptions[index] || []).find(
      (stock) => String(stock.source_stock_id) === String(sourceStockId),
    );

    setItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              source_stock_id: sourceStockId,
              batch_number: selectedStock?.batch_number || "",
              quantity: "",
            }
          : item,
      ),
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!lorryId) {
      alert("Please select a lorry");
      return;
    }

    if (items.length === 0) {
      alert("Please add loading items");
      return;
    }

    for (let i = 0; i < items.length; i++) {
      const item = items[i];

      if (
        !item.owner_type ||
        !item.size ||
        !item.source_stock_id ||
        !item.quantity
      ) {
        alert(`Please complete Loading Item ${i + 1}`);
        return;
      }

      if (item.owner_type === "FILLING" && !item.filling_id) {
        alert(`Please select Filling ID for Item ${i + 1}`);
        return;
      }

      const selectedStock = (stockOptions[i] || []).find(
        (stock) =>
          String(stock.source_stock_id) === String(item.source_stock_id),
      );

      if (
        !selectedStock ||
        Number(item.quantity) <= 0 ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) > Number(selectedStock.current_balance)
      ) {
        alert(`Invalid quantity for Loading Item ${i + 1}`);
        return;
      }
    }

    try {
      setIsSaving(true);

      const payload = {
        lorry_id: lorryId,
        items: items.map((item) => ({
          owner_type: item.owner_type,
          filling_id: item.filling_id || null,
          size: item.size,
          source_stock_id: Number(item.source_stock_id),
          quantity: Number(item.quantity),
        })),
      };

      const res = await saveLorryLoading(payload);

      alert(res.data?.message || "Lorry loading saved successfully!");

      onClose();
    } catch (err) {
      console.error("Save Lorry Loading Error:", err);

      alert(err.response?.data?.message || "Failed to save lorry loading");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-5xl max-h-[95vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white px-6 py-4">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              Load Stock to Lorry
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Select lorry and stock details
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-2 text-xl text-gray-400 hover:bg-gray-100"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-7 rounded-xl border bg-gray-50 p-5">
            <h3 className="mb-4 font-semibold text-gray-800">Lorry Details</h3>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Lorry Number
                </label>
                <select
                  value={lorryId}
                  onChange={(e) => setLorryId(e.target.value)}
                  required
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                >
                  <option value="">Select lorry</option>
                  {lorries.map((lorry) => (
                    <option key={lorry.lorry_id} value={lorry.lorry_id}>
                      {lorry.lorry_number}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Loading Date
                </label>
                <input
                  type="date"
                  defaultValue={new Date().toLocaleDateString("en-CA")}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                />
              </div>
            </div>
          </div>

          <div className="mb-4">
            <h3 className="text-lg font-semibold text-gray-800">
              Loading Items
            </h3>
            <p className="text-sm text-gray-500">
              Select stock owner, size, batch and quantity
            </p>
          </div>

          <div className="space-y-4">
            {items.map((item, index) => (
              <div
                key={index}
                className="rounded-xl border border-gray-200 bg-white p-5"
              >
                <h4 className="mb-4 font-semibold text-gray-800">
                  Loading Item {index + 1}
                </h4>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Stock Owner
                    </label>
                    <select
                      value={item.owner_type}
                      onChange={(e) => handleOwnerChange(index, e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                    >
                      <option value="">Select stock owner</option>
                      <option value="COMPANY">Company</option>
                      <option value="CUSTOMER">Customer</option>
                      <option value="FILLING">Filling</option>
                    </select>
                  </div>

                  {item.owner_type === "FILLING" && (
                    <div>
                      <label className="mb-1.5 block text-sm font-medium">
                        Filling ID
                      </label>
                      <select
                        value={item.filling_id}
                        onChange={(e) => {
                          setItems((prev) =>
                            prev.map((row, i) =>
                              i === index
                                ? {
                                    ...row,
                                    filling_id: e.target.value,
                                    size: "",
                                    source_stock_id: "",
                                    batch_number: "",
                                    quantity: "",
                                  }
                                : row,
                            ),
                          );
                        }}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                      >
                        <option value="">Select filling</option>
                        {[
                          ...new Set(
                            (stockOptions[index] || [])
                              .map((stock) => stock.filling_id)
                              .filter(Boolean),
                          ),
                        ].map((id) => (
                          <option key={id} value={id}>
                            {id}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Size
                    </label>
                    <select
                      value={item.size}
                      onChange={(e) => handleSizeChange(index, e.target.value)}
                      disabled={!item.owner_type}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                    >
                      <option value="">Select size</option>
                      {getSizes(index)
                        .filter(
                          (size) =>
                            item.owner_type !== "FILLING" ||
                            (stockOptions[index] || []).some(
                              (stock) =>
                                String(stock.size) === String(size) &&
                                String(stock.filling_id) ===
                                  String(item.filling_id),
                            ),
                        )
                        .map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Batch Number
                    </label>
                    <select
                      value={item.source_stock_id}
                      onChange={(e) => handleBatchChange(index, e.target.value)}
                      disabled={!item.size}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                    >
                      <option value="">Select batch</option>
                      {getBatches(index, item).map((stock) => (
                        <option
                          key={stock.source_stock_id}
                          value={stock.source_stock_id}
                        >
                          {stock.batch_number} - {stock.product_name} -
                          Available: {stock.current_balance}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={
                        (stockOptions[index] || []).find(
                          (stock) =>
                            String(stock.source_stock_id) ===
                            String(item.source_stock_id),
                        )?.current_balance || undefined
                      }
                      value={item.quantity}
                      onChange={(e) =>
                        updateItem(index, "quantity", e.target.value)
                      }
                      placeholder="Enter quantity"
                      disabled={!item.source_stock_id}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addRow}
            className="mt-5 w-full rounded-xl border-2 border-dashed border-blue-300 bg-blue-50 py-3 font-semibold text-blue-700 hover:bg-blue-100"
          >
            + Add Another Item
          </button>

          <div className="mt-7 flex justify-end gap-3 border-t pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border px-6 py-2.5"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-blue-600 px-7 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save Loading"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
