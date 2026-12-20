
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
  selected_batches: [],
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
    payment_method: "Cash",
    remarks: "",
  });

  const [items, setItems] = useState([{ ...emptyItem }]);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // LOAD DATA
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

      // Restore old distribution quantities to available stock.
      const mergedStock = stockData.map((stockItem) => ({
        ...stockItem,
      }));

      details.forEach((item) => {
        const existing = mergedStock.find(
          (s) =>
            String(s.lorry_stock_id) === String(item.lorry_stock_id)
        );

        if (existing) {
          existing.current_balance =
            Number(existing.current_balance || 0) +
            Number(item.quantity || 0);
        } else {
          mergedStock.push({
            lorry_stock_id: item.lorry_stock_id,
            owner_type: item.stock_owner,
            filling_id: item.filling_id,
            size: item.stock_size,
            product_id: item.product_id,
            product_name: item.product_name,
            batch_number: item.batch_number,
            current_balance: Number(item.quantity || 0),
          });
        }
      });

      setCustomers(customersData);
      setStock(mergedStock);
      setLorry(stockResponse.data.lorry || null);

      setFormData({
        customer_id: first.customer_id,
        distribution_date: String(first.distribution_date).slice(0, 10),
        book_invoice_no: first.book_invoice_no || "",
        payment_method: first.payment_method || "Cash",
        remarks: first.remarks || "",
      });

      // Group old distribution items by product, size and price.
      const groupedItems = [];

      details.forEach((item) => {
        const existingGroup = groupedItems.find(
          (group) =>
            String(group.stock_owner) === String(item.stock_owner) &&
            String(group.filling_id || "") === String(item.filling_id || "") &&
            String(group.stock_size) === String(item.stock_size) &&
            String(group.product_id) === String(item.product_id) &&
            Number(group.unit_price) === Number(item.unit_price)
        );

        const selectedStock = mergedStock.find(
          (s) =>
            String(s.lorry_stock_id) === String(item.lorry_stock_id)
        );

        const batch = {
          lorry_stock_id: item.lorry_stock_id,
          batch_number: item.batch_number,
          current_balance: Number(selectedStock?.current_balance || 0),
          quantity: String(item.quantity),
        };

        if (existingGroup) {
          const existingBatch = existingGroup.selected_batches.find(
            (b) =>
              String(b.lorry_stock_id) === String(item.lorry_stock_id)
          );

          if (existingBatch) {
            existingBatch.quantity = String(
              Number(existingBatch.quantity) + Number(item.quantity)
            );
          } else {
            existingGroup.selected_batches.push(batch);
          }
        } else {
          groupedItems.push({
            stock_owner: item.stock_owner || "",
            filling_id: item.filling_id || "",
            stock_size: item.stock_size || "",
            product_id: item.product_id || "",
            selected_batches: [batch],
            unit_price: String(item.unit_price),
          });
        }
      });

      setItems(groupedItems.length > 0 ? groupedItems : [{ ...emptyItem }]);

    } catch (err) {
      console.error("Load Distribution Edit Error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Failed to load distribution"
      );
    } finally {
      setLoading(false);
    }
  }, [id, userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // FORM CHANGE
  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  // ITEM CHANGE
  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;

        const updated = { ...item, [field]: value };

        if (field === "stock_owner") {
          updated.filling_id = "";
          updated.stock_size = "";
          updated.product_id = "";
          updated.selected_batches = [];
        }

        if (field === "filling_id") {
          updated.stock_size = "";
          updated.product_id = "";
          updated.selected_batches = [];
        }

        if (field === "stock_size") {
          updated.product_id = "";
          updated.selected_batches = [];
        }

        if (field === "product_id") {
          updated.selected_batches = [];
        }

        if (field === "selected_batches") {
          updated.selected_batches = value.map((batch) => {
            const previousBatch = item.selected_batches.find(
              (b) =>
                String(b.lorry_stock_id) ===
                String(batch.value ?? batch.lorry_stock_id)
            );

            return {
              lorry_stock_id: batch.value ?? batch.lorry_stock_id,
              batch_number: batch.label ?? batch.batch_number,
              current_balance: batch.current_balance,
              quantity: previousBatch?.quantity ?? batch.quantity ?? "",
            };
          });
        }

        return updated;
      })
    );

    setErrors((prev) => {
      const next = { ...prev };
      delete next[`${field}_${index}`];
      return next;
    });
  };

  // ADD ITEM
  const addRow = () => {
    setItems((prev) => [...prev, { ...emptyItem }]);
  };

  // REMOVE ITEM
  const removeRow = (index) => {
    if (items.length === 1) return;

    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // VALIDATE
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

      if (!item.selected_batches || item.selected_batches.length === 0) {
        validation[`batch_${index}`] = "Select at least one batch";
      }

      item.selected_batches.forEach((batch) => {
        const quantity = Number(batch.quantity);

        if (
          !batch.quantity ||
          !Number.isInteger(quantity) ||
          quantity <= 0
        ) {
          validation[`quantity_${index}_${batch.lorry_stock_id}`] =
            "Valid quantity required";
        } else if (quantity > Number(batch.current_balance)) {
          validation[`quantity_${index}_${batch.lorry_stock_id}`] =
            `Maximum available quantity is ${batch.current_balance}`;
        }
      });

      if (
        item.unit_price === "" ||
        !Number.isFinite(Number(item.unit_price)) ||
        Number(item.unit_price) < 0
      ) {
        validation[`price_${index}`] = "Valid unit price required";
      }
    });

    // SAME PRODUCT + SIZE MUST HAVE SAME PRICE
    const priceByProductSize = new Map();

    items.forEach((item, index) => {
      if (
        !item.product_id ||
        !item.stock_size ||
        item.unit_price === "" ||
        !Number.isFinite(Number(item.unit_price)) ||
        Number(item.unit_price) < 0
      ) {
        return;
      }

      const key = `${item.product_id}-${item.stock_size}`;
      const price = Number(item.unit_price).toFixed(2);

      if (priceByProductSize.has(key)) {
        const previous = priceByProductSize.get(key);

        if (previous.price !== price) {
          validation[`price_${index}`] =
            "Same Product and Size must have the same Unit Price.";

          validation[`price_${previous.index}`] =
            "Same Product and Size must have the same Unit Price.";
        }
      } else {
        priceByProductSize.set(key, {
          price,
          index,
        });
      }
    });

    return validation;
  };

  // SUBMIT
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
        payment_method: formData.payment_method,
        remarks: formData.remarks || null,

        items: items.flatMap((item) =>
          item.selected_batches.map((batch) => ({
            lorry_stock_id: Number(batch.lorry_stock_id),
            owner_type: item.stock_owner,
            product_id: Number(item.product_id),
            quantity: Number(batch.quantity),
            unit_price: Number(item.unit_price),
          }))
        ),
      };

      await updateMyLorryDistribution(id, payload);

      alert("Distribution updated successfully!");

      navigate("/lorry-operator/distributions");

    } catch (err) {
      console.error("Update Distribution Error:", err);

      setError(
        err.response?.data?.message ||
        "Failed to update distribution"
      );
    } finally {
      setSaving(false);
    }
  };

  // GRAND TOTAL
  const grandTotal = items.reduce((total, item) => {
    const quantity = item.selected_batches.reduce(
      (sum, batch) => sum + Number(batch.quantity || 0),
      0
    );

    return total + quantity * (Number(item.unit_price) || 0);
  }, 0);

  // LOADING
  if (loading) {
    return (
      <div className="p-6 text-center text-gray-600">
        Loading distribution details...
      </div>
    );
  }

  // MAIN FORM
  return (
    <div className="p-6">

      {/* HEADER */}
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

          {/* DISTRIBUTION DETAILS */}
          <div className="mb-7 rounded-xl border border-gray-200 bg-gray-50 p-5">
            <h3 className="mb-4 font-semibold text-gray-800">
              Distribution Details
            </h3>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

              {/* CUSTOMER */}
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
                        (c) =>
                          String(c.value) === String(formData.customer_id)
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

              {/* DATE */}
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

                {errors.distribution_date && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.distribution_date}
                  </p>
                )}
              </div>

              {/* BOOK INVOICE */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Book Invoice No
                </label>

                <input
                  type="text"
                  name="book_invoice_no"
                  value={formData.book_invoice_no}
                  onChange={handleChange}
                  placeholder="Enter invoice number"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                />
              </div>
            </div>
          </div>

          {/* ITEMS HEADER */}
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

          {/* ITEM ROWS */}
          <div className="space-y-4">
            {items.map((item, index) => {
              const ownerStock = stock.filter(
                (s) => s.owner_type === item.stock_owner
              );

              const fillingIds = [
                ...new Set(
                  ownerStock
                    .filter((s) => s.filling_id != null)
                    .map((s) => String(s.filling_id))
                ),
              ];

              const fillingStock =
                item.stock_owner === "FILLING"
                  ? ownerStock.filter(
                      (s) =>
                        String(s.filling_id) === String(item.filling_id)
                    )
                  : ownerStock;

              const sizes = [
                ...new Set(
                  fillingStock.map((s) => s.size).filter(Boolean)
                ),
              ];

              const products = [
                ...new Map(
                  fillingStock
                    .filter(
                      (s) => String(s.size) === String(item.stock_size)
                    )
                    .map((s) => [
                      String(s.product_id),
                      {
                        product_id: s.product_id,
                        product_name: s.product_name,
                      },
                    ])
                ).values(),
              ];

              const batches = fillingStock.filter(
                (s) =>
                  String(s.size) === String(item.stock_size) &&
                  String(s.product_id) === String(item.product_id) &&
                  Number(s.current_balance) > 0
              );

              return (
                <div
                  key={index}
                  className="rounded-xl border border-gray-200 p-5 shadow-sm"
                >

                  {/* ITEM TITLE */}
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

                    {/* STOCK OWNER */}
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Stock Owner *
                      </label>

                      <select
                        value={item.stock_owner}
                        onChange={(e) =>
                          handleItemChange(
                            index,
                            "stock_owner",
                            e.target.value
                          )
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

                    {/* FILLING */}
                    {item.stock_owner === "FILLING" && (
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">
                          Filling ID *
                        </label>

                        <select
                          value={item.filling_id}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "filling_id",
                              e.target.value
                            )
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

                        {errors[`filling_${index}`] && (
                          <p className="mt-1 text-xs text-red-500">
                            {errors[`filling_${index}`]}
                          </p>
                        )}
                      </div>
                    )}

                    {/* SIZE */}
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Size *
                      </label>

                      <select
                        value={item.stock_size}
                        onChange={(e) =>
                          handleItemChange(
                            index,
                            "stock_size",
                            e.target.value
                          )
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

                      {errors[`size_${index}`] && (
                        <p className="mt-1 text-xs text-red-500">
                          {errors[`size_${index}`]}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* PRODUCT */}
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
                            (p) =>
                              String(p.value) === String(item.product_id)
                          ) || null
                      }
                      onChange={(selected) =>
                        handleItemChange(
                          index,
                          "product_id",
                          selected?.value || ""
                        )
                      }
                      placeholder="Search product..."
                      isSearchable
                      isClearable
                      isDisabled={!item.stock_size}
                    />

                    {errors[`product_${index}`] && (
                      <p className="mt-1 text-xs text-red-500">
                        {errors[`product_${index}`]}
                      </p>
                    )}
                  </div>

                  {/* BATCH MULTI SELECT */}
                  <div className="mt-4">
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Batch Numbers *
                    </label>

                    <Select
                      isMulti
                      options={batches.map((batch) => ({
                        value: batch.lorry_stock_id,
                        label: batch.batch_number,
                        current_balance: batch.current_balance,
                      }))}
                      value={item.selected_batches.map((batch) => ({
                        value: batch.lorry_stock_id,
                        label: batch.batch_number,
                        current_balance: batch.current_balance,
                      }))}
                      onChange={(selected) =>
                        handleItemChange(
                          index,
                          "selected_batches",
                          selected || []
                        )
                      }
                      placeholder="Select batches..."
                      isSearchable
                      isClearable
                      isDisabled={!item.product_id}
                    />

                    {errors[`batch_${index}`] && (
                      <p className="mt-1 text-xs text-red-500">
                        {errors[`batch_${index}`]}
                      </p>
                    )}
                  </div>

                  {/* BATCH QUANTITIES */}
                  {item.selected_batches.length > 0 && (
                    <div className="mt-4 space-y-3">
                      <h4 className="font-medium text-gray-700">
                        Enter Quantity for Each Batch
                      </h4>

                      {item.selected_batches.map((batch) => (
                        <div
                          key={batch.lorry_stock_id}
                          className="grid grid-cols-1 gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 md:grid-cols-2"
                        >
                          <div>
                            <p className="font-medium text-gray-800">
                              Batch: {batch.batch_number}
                            </p>

                            <p className="text-sm text-green-700">
                              Available: {batch.current_balance}
                            </p>
                          </div>

                          <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">
                              Quantity *
                            </label>

                            <input
                              type="number"
                              min="1"
                              max={batch.current_balance}
                              value={batch.quantity}
                              onChange={(e) => {
                                const quantity = e.target.value;
                                const max = Number(batch.current_balance);
                                const errorKey =
                                  `quantity_${index}_${batch.lorry_stock_id}`;

                                setItems((prev) =>
                                  prev.map((row, rowIndex) =>
                                    rowIndex !== index
                                      ? row
                                      : {
                                          ...row,
                                          selected_batches:
                                            row.selected_batches.map((b) =>
                                              String(b.lorry_stock_id) ===
                                              String(batch.lorry_stock_id)
                                                ? { ...b, quantity }
                                                : b
                                            ),
                                        }
                                  )
                                );

                                setErrors((prev) => {
                                  const next = { ...prev };

                                  if (
                                    quantity !== "" &&
                                    Number(quantity) > max
                                  ) {
                                    next[errorKey] =
                                      `Maximum available quantity is ${max}`;
                                  } else {
                                    delete next[errorKey];
                                  }

                                  return next;
                                });
                              }}
                              placeholder="Enter quantity"
                              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                            />

                            {errors[
                              `quantity_${index}_${batch.lorry_stock_id}`
                            ] && (
                              <p className="mt-1 text-xs text-red-500">
                                {
                                  errors[
                                    `quantity_${index}_${batch.lorry_stock_id}`
                                  ]
                                }
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* UNIT PRICE */}
                  <div className="mt-4">
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Unit Price *
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.unit_price}
                      onChange={(e) =>
                        handleItemChange(
                          index,
                          "unit_price",
                          e.target.value
                        )
                      }
                      placeholder="Enter unit price"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                    />

                    {errors[`price_${index}`] && (
                      <p className="mt-1 text-xs text-red-500">
                        {errors[`price_${index}`]}
                      </p>
                    )}
                  </div>

                  {/* ITEM TOTAL */}
                  <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-4">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-gray-700">
                        Item Total
                      </span>

                      <span className="text-lg font-bold text-blue-700">
                        Rs.{" "}
                        {(
                          item.selected_batches.reduce(
                            (sum, batch) =>
                              sum + Number(batch.quantity || 0),
                            0
                          ) * (Number(item.unit_price) || 0)
                        ).toLocaleString("en-LK", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ADD ITEM */}
          <button
            type="button"
            onClick={addRow}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-100"
          >
            <span className="text-lg">+</span>
            Add Another Product
          </button>

          {/* GRAND TOTAL */}
          <div className="mt-6 rounded-xl border-2 border-green-200 bg-green-50 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-800">
                  Grand Total
                </h3>

                <p className="text-sm text-gray-500">
                  Total of all distribution items
                </p>
              </div>

              <span className="text-2xl font-bold text-green-700">
                Rs.{" "}
                {grandTotal.toLocaleString("en-LK", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>

          {/* PAYMENT METHOD */}
          <div className="mt-6">
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Payment Method
            </label>

            <select
              name="payment_method"
              value={formData.payment_method}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
              <option value="Bank">Bank</option>
            </select>
          </div>

          {/* REMARKS */}
          <div className="mt-6">
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Remarks
            </label>

            <textarea
              name="remarks"
              value={formData.remarks}
              onChange={handleChange}
              rows={3}
              placeholder="Enter additional notes..."
              className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
            />
          </div>

          {/* BUTTONS */}
          <div className="mt-7 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() =>
                navigate("/lorry-operator/distributions")
              }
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
