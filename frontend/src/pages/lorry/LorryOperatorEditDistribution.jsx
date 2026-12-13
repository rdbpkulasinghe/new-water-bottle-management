import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Select from "react-select";
import { Trash2 } from "lucide-react";

import { getCustomers } from "../../api/customerApi";
import {
  getLorryDistributionStock,
  getMyLorryDistributionById,
  updateMyLorryDistribution,
} from "../../api/lorryApi";

const emptyItem = {
  stock_owner: "",
  filling_id: "",
  stock_size: "",
  product_id: "",
  lorry_stock_id: "",
  quantity: "",
  unit_price: "",
};

export default function LorryOperatorEditDistribution() {
  const navigate = useNavigate();
  const { id } = useParams();

  const user = JSON.parse(localStorage.getItem("user") || "null");
  const userId = user?.id;

  const [customers, setCustomers] = useState([]);
  const [stock, setStock] = useState([]);
  const [lorry, setLorry] = useState(null);

  const [formData, setFormData] = useState({
    customer_id: "",
    distribution_date: "",
    book_invoice_no: "",
    remarks: "",
  });

  const [items, setItems] = useState([{ ...emptyItem }]);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      if (!userId) {
        throw new Error("Login user ID not found");
      }

      const [customerResponse, stockResponse, detailResponse] =
        await Promise.all([
          getCustomers(),
          getLorryDistributionStock(userId),
          getMyLorryDistributionById(id, userId),
        ]);

      const customersData = customerResponse.data || [];
      const stockData = stockResponse.data.stock || [];
      const details = detailResponse.data || [];

      if (details.length === 0) {
        throw new Error("Distribution details not found");
      }

      const first = details[0];

      // Include old batches even when their available balance is zero.
      const mergedStock = [...stockData];

      details.forEach((item) => {
        const exists = mergedStock.some(
          (s) =>
            String(s.lorry_stock_id) === String(item.lorry_stock_id),
        );

        if (!exists) {
          mergedStock.push({
            lorry_stock_id: item.lorry_stock_id,
            owner_type: item.stock_owner,
            filling_id: item.filling_id,
            size: item.stock_size,
            product_id: item.product_id,
            product_name: item.product_name,
            batch_number: item.batch_number,
            current_balance: Number(item.current_balance || 0),
          });
        } else {
          // Restore this distribution's old quantity for edit validation.
          const existing = mergedStock.find(
            (s) =>
              String(s.lorry_stock_id) === String(item.lorry_stock_id),
          );

          existing.current_balance =
            Number(existing.current_balance || 0) +
            Number(item.quantity || 0);
        }
      });

      setCustomers(customersData);
      setStock(mergedStock);
      setLorry(stockResponse.data.lorry || null);

      setFormData({
        customer_id: first.customer_id,
        distribution_date: String(first.distribution_date).slice(0, 10),
        book_invoice_no: first.book_invoice_no || "",
        remarks: first.remarks || "",
      });

      setItems(
        details.map((item) => ({
          stock_owner: item.stock_owner || "",
          filling_id: item.filling_id || "",
          stock_size: item.stock_size || "",
          product_id: item.product_id || "",
          lorry_stock_id: item.lorry_stock_id || "",
          quantity: String(item.quantity),
          unit_price: String(item.unit_price),
        })),
      );
    } catch (err) {
      console.error("Load Distribution Edit Error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load distribution",
      );
    } finally {
      setLoading(false);
    }
  }, [id, userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;

        const updated = { ...item, [field]: value };

        if (field === "stock_owner") {
          updated.filling_id = "";
          updated.stock_size = "";
          updated.product_id = "";
          updated.lorry_stock_id = "";
          updated.quantity = "";
        }

        if (field === "filling_id") {
          updated.stock_size = "";
          updated.product_id = "";
          updated.lorry_stock_id = "";
          updated.quantity = "";
        }

        if (field === "stock_size") {
          updated.product_id = "";
          updated.lorry_stock_id = "";
          updated.quantity = "";
        }

        if (field === "product_id") {
          updated.lorry_stock_id = "";
          updated.quantity = "";
        }

        if (field === "lorry_stock_id") {
          updated.quantity = "";
        }

        return updated;
      }),
    );

    setErrors((prev) => {
      const next = { ...prev };
      delete next[`${field}_${index}`];
      return next;
    });
  };

  const addRow = () => {
    setItems((prev) => [...prev, { ...emptyItem }]);
  };

  const removeRow = (index) => {
    if (items.length === 1) return;

    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const validation = {};

    if (!formData.customer_id) {
      validation.customer_id = "Customer required";
    }

    if (!formData.distribution_date) {
      validation.distribution_date = "Date required";
    }

    items.forEach((item, index) => {
      if (!item.stock_owner) {
        validation[`owner_${index}`] = "Stock owner required";
      }

      if (item.stock_owner === "FILLING" && !item.filling_id) {
        validation[`filling_${index}`] = "Filling required";
      }

      if (!item.stock_size) {
        validation[`size_${index}`] = "Size required";
      }

      if (!item.product_id) {
        validation[`product_${index}`] = "Product required";
      }

      if (!item.lorry_stock_id) {
        validation[`batch_${index}`] = "Batch required";
      }

      const selectedStock = stock.find(
        (s) => String(s.lorry_stock_id) === String(item.lorry_stock_id),
      );

      if (!item.quantity || Number(item.quantity) <= 0) {
        validation[`quantity_${index}`] = "Valid quantity required";
      } else if (
        selectedStock &&
        Number(item.quantity) > Number(selectedStock.current_balance)
      ) {
        validation[`quantity_${index}`] =
          `Maximum available quantity is ${selectedStock.current_balance}`;
      }

      if (
        item.unit_price === "" ||
        !Number.isFinite(Number(item.unit_price)) ||
        Number(item.unit_price) < 0
      ) {
        validation[`price_${index}`] = "Valid unit price required";
      }
    });

    return validation;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const validation = validateForm();
    setErrors(validation);

    if (Object.keys(validation).length > 0) return;

    try {
      setSaving(true);

      const payload = {
        user_id: Number(userId),
        customer_id: Number(formData.customer_id),
        distribution_date: formData.distribution_date,
        book_invoice_no: formData.book_invoice_no || null,
        remarks: formData.remarks || null,

        items: items.map((item) => ({
          lorry_stock_id: Number(item.lorry_stock_id),
          owner_type: item.stock_owner,
          product_id: Number(item.product_id),
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
        })),
      };

      await updateMyLorryDistribution(id, payload);

      alert("Distribution updated successfully!");

      navigate("/lorry-operator/distributions");
    } catch (err) {
      console.error("Update Distribution Error:", err);
      setError(
        err.response?.data?.message ||
          "Failed to update distribution",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-600">
        Loading distribution details...
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Edit Lorry Distribution
          </h1>

          {lorry && (
            <p className="mt-1 text-sm text-gray-500">
              Lorry: {lorry.lorry_number}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigate("/lorry-operator/distributions")}
          className="rounded-lg bg-gray-600 px-4 py-2 text-white hover:bg-gray-700"
        >
          Back to Distributions
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!lorry ? (
        <div className="rounded-xl bg-white p-6 text-center text-gray-600 shadow">
          No assigned lorry found.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-white p-6 shadow"
        >
          <div className="mb-7 rounded-xl border border-gray-200 bg-gray-50 p-5">
            <h3 className="mb-4 font-semibold text-gray-800">
              Distribution Details
            </h3>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Customer *
                </label>

                <Select
                  options={customers.map((c) => ({
                    value: c.customer_id,
                    label: c.customer_name,
                  }))}
                  value={
                    customers
                      .map((c) => ({
                        value: c.customer_id,
                        label: c.customer_name,
                      }))
                      .find(
                        (c) => String(c.value) === String(formData.customer_id),
                      ) || null
                  }
                  onChange={(selected) =>
                    setFormData((prev) => ({
                      ...prev,
                      customer_id: selected?.value || "",
                    }))
                  }
                  placeholder="Search customer..."
                  isSearchable
                  isClearable
                />

                {errors.customer_id && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.customer_id}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Distribution Date *
                </label>

                <input
                  type="date"
                  name="distribution_date"
                  value={formData.distribution_date}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Book Invoice No
                </label>

                <input
                  type="text"
                  name="book_invoice_no"
                  value={formData.book_invoice_no}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">
                Distribution Items
              </h3>
              <p className="text-sm text-gray-500">
                Edit products from your assigned lorry stock
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
              {items.length} {items.length === 1 ? "Item" : "Items"}
            </span>
          </div>

          <div className="space-y-4">
            {items.map((item, index) => {
              const ownerStock = stock.filter(
                (s) => s.owner_type === item.stock_owner,
              );

              const fillingIds = [
                ...new Set(
                  ownerStock
                    .filter((s) => s.filling_id != null)
                    .map((s) => String(s.filling_id)),
                ),
              ];

              const fillingStock =
                item.stock_owner === "FILLING"
                  ? ownerStock.filter(
                      (s) => String(s.filling_id) === String(item.filling_id),
                    )
                  : ownerStock;

              const sizes = [
                ...new Set(fillingStock.map((s) => s.size).filter(Boolean)),
              ];

              const products = [
                ...new Map(
                  fillingStock
                    .filter((s) => String(s.size) === String(item.stock_size))
                    .map((s) => [
                      String(s.product_id),
                      {
                        product_id: s.product_id,
                        product_name: s.product_name,
                      },
                    ]),
                ).values(),
              ];

              const batches = fillingStock.filter(
                (s) =>
                  String(s.size) === String(item.stock_size) &&
                  String(s.product_id) === String(item.product_id) &&
                  Number(s.current_balance) > 0,
              );

              const selectedBatch = stock.find(
                (s) => String(s.lorry_stock_id) === String(item.lorry_stock_id),
              );

              return (
                <div
                  key={index}
                  className="rounded-xl border border-gray-200 p-5 shadow-sm"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                        {index + 1}
                      </div>

                      <h4 className="font-semibold text-gray-800">
                        Product Item
                      </h4>
                    </div>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow(index)}
                        className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                      >
                        <Trash2 size={16} />
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Stock Owner *
                      </label>

                      <select
                        value={item.stock_owner}
                        onChange={(e) =>
                          handleItemChange(index, "stock_owner", e.target.value)
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                      >
                        <option value="">Select stock owner</option>
                        <option value="COMPANY">Company</option>
                        <option value="CUSTOMER">Customer</option>
                        <option value="FILLING">Filling</option>
                      </select>

                      {errors[`owner_${index}`] && (
                        <p className="mt-1 text-xs text-red-500">
                          {errors[`owner_${index}`]}
                        </p>
                      )}
                    </div>

                    {item.stock_owner === "FILLING" && (
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">
                          Filling ID *
                        </label>

                        <select
                          value={item.filling_id}
                          onChange={(e) =>
                            handleItemChange(index, "filling_id", e.target.value)
                          }
                          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                        >
                          <option value="">Select filling</option>
                          {fillingIds.map((fillingId) => (
                            <option key={fillingId} value={fillingId}>
                              {fillingId}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Size *
                      </label>

                      <select
                        value={item.stock_size}
                        onChange={(e) =>
                          handleItemChange(index, "stock_size", e.target.value)
                        }
                        disabled={
                          !item.stock_owner ||
                          (item.stock_owner === "FILLING" && !item.filling_id)
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm disabled:bg-gray-100"
                      >
                        <option value="">Select size</option>
                        {sizes.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Product *
                    </label>

                    <Select
                      options={products.map((p) => ({
                        value: p.product_id,
                        label: p.product_name,
                      }))}
                      value={
                        products
                          .map((p) => ({
                            value: p.product_id,
                            label: p.product_name,
                          }))
                          .find(
                            (p) => String(p.value) === String(item.product_id),
                          ) || null
                      }
                      onChange={(selected) =>
                        handleItemChange(
                          index,
                          "product_id",
                          selected?.value || "",
                        )
                      }
                      placeholder="Search product..."
                      isSearchable
                      isClearable
                      isDisabled={!item.stock_size}
                    />
                  </div>

                  <div className="mt-4">
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Batch Number *
                    </label>

                    <select
                      value={item.lorry_stock_id}
                      onChange={(e) =>
                        handleItemChange(
                          index,
                          "lorry_stock_id",
                          e.target.value,
                        )
                      }
                      disabled={!item.product_id}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm disabled:bg-gray-100"
                    >
                      <option value="">Select available batch</option>
                      {batches.map((batch) => (
                        <option
                          key={batch.lorry_stock_id}
                          value={batch.lorry_stock_id}
                        >
                          {batch.batch_number} — Available:{" "}
                          {batch.current_balance}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedBatch && (
                    <div className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
                      Available Quantity:{" "}
                      <strong>{selectedBatch.current_balance}</strong>
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Quantity *
                      </label>

                      <input
                        type="number"
                        min="1"
                        max={selectedBatch?.current_balance || undefined}
                        value={item.quantity}
                        onChange={(e) =>
                          handleItemChange(index, "quantity", e.target.value)
                        }
                        disabled={!selectedBatch}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm disabled:bg-gray-100"
                      />

                      {errors[`quantity_${index}`] && (
                        <p className="mt-1 text-xs text-red-500">
                          {errors[`quantity_${index}`]}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Unit Price *
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unit_price}
                        onChange={(e) =>
                          handleItemChange(index, "unit_price", e.target.value)
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                      />

                      {errors[`price_${index}`] && (
                        <p className="mt-1 text-xs text-red-500">
                          {errors[`price_${index}`]}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addRow}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-100"
          >
            <span className="text-lg">+</span>
            Add Another Product
          </button>

          <div className="mt-6">
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Remarks
            </label>

            <textarea
              name="remarks"
              value={formData.remarks}
              onChange={handleChange}
              rows={3}
              className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
            />
          </div>

          <div className="mt-7 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => navigate("/lorry-operator/distributions")}
              className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              disabled={saving}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-7 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? "Updating..." : "Update Distribution"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}