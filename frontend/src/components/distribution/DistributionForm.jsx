import { useEffect, useState } from "react";
import {
  createDistribution,
  updateDistribution,
  getDistributions,
  getFinishedGoodsStock,
} from "../../api/distributionApi";

import { Trash2 } from "lucide-react";
import Select from "react-select";

export default function DistributionForm({
  setIsOpen,
  setRecords,
  customers,
  products,
  editing,
}) {
  const [formData, setFormData] = useState({
    customer_id: "",
    distribution_date: "",
    book_invoice_no: "",
    remarks: "",
  });

  const [finishedGoods, setFinishedGoods] = useState([]);

  const [items, setItems] = useState([
    {
      stock_owner: "",
      stock_customer_id: "",
      stock_size: "",
      product_id: "",
      quantity: "",
      unit_price: "",
    },
  ]);

  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");

  // =====================================
  // LOAD FINISHED GOODS STOCK
  // =====================================

  useEffect(() => {
    const loadFinishedGoods = async () => {
      try {
        const response = await getFinishedGoodsStock();

        setFinishedGoods(response.data);
      } catch (err) {
        console.log(err);
        setError("Failed to load finished goods stock");
      }
    };

    loadFinishedGoods();
  }, []);

  // =====================================
  // LOAD EDIT DATA
  // =====================================

  useEffect(() => {
    if (editing) {
      setFormData({
        customer_id: editing.customer_id,
        distribution_date: editing.distribution_date?.split("T")[0] || "",
        book_invoice_no: editing.book_invoice_no || "",
        remarks: editing.remarks || "",
      });

      setItems(
        editing.items.map((item) => ({
          stock_owner:
            item.owner_type || (item.customer_id ? "CUSTOMER" : "COMPANY"),

          stock_customer_id: item.customer_id || "",

          stock_size: item.size || "",

          product_id: item.product_id,

          quantity: item.quantity,

          unit_price: item.unit_price,
        })),
      );
    }
  }, [editing]);

  // =====================================
  // INPUT CHANGE
  // =====================================

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // =====================================
  // ITEM CHANGE
  // =====================================

  const handleItemChange = (index, field, value) => {
    const data = [...items];

    data[index][field] = value;

    // =========================
    // OWNER CHANGE
    // =========================

    if (field === "stock_owner") {
      data[index].stock_customer_id = "";
      data[index].stock_size = "";
      data[index].product_id = "";
    }

    // =========================
    // SIZE CHANGE
    // =========================

    if (field === "stock_size") {
      data[index].product_id = "";
      data[index].stock_customer_id = "";
    }

    // =========================
    // PRODUCT CHANGE
    // =========================

    if (field === "product_id") {
      const selected = finishedGoods.find(
        (p) =>
          String(p.product_id) === String(value) &&
          p.owner_type === data[index].stock_owner &&
          String(p.size) === String(data[index].stock_size),
      );

      if (selected) {
        data[index].stock_customer_id = selected.customer_id || "";
      }
    }

    setItems(data);
  };

  // =====================================
  // ADD ROW
  // =====================================

  const addRow = () => {
    setItems([
      ...items,
      {
        stock_owner: "",
        stock_customer_id: "",
        stock_size: "",
        product_id: "",
        quantity: "",
        unit_price: "",
      },
    ]);
  };

  // =====================================
  // REMOVE ROW
  // =====================================

  const removeRow = (index) => {
    if (items.length === 1) return;

    const data = [...items];

    data.splice(index, 1);

    setItems(data);
  };

  // =====================================
  // VALIDATE
  // =====================================

  const validateForm = () => {
    let e = {};

    if (!formData.customer_id) {
      e.customer_id = "Customer required";
    }

    if (!formData.distribution_date) {
      e.distribution_date = "Date required";
    }

    items.forEach((item, i) => {
      if (!item.stock_owner) {
        e[`owner_${i}`] = "Stock owner required";
      }

      if (!item.product_id) {
        e[`product_${i}`] = "Product required";
      }

      if (!item.quantity) {
        e[`quantity_${i}`] = "Quantity required";
      }

      if (!item.unit_price) {
        e[`price_${i}`] = "Price required";
      }
    });

    return e;
  };

  // =====================================
  // SUBMIT
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const validation = validateForm();

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    try {
      const data = {
        ...formData,

        customer_id: Number(formData.customer_id),

        items: items.map((item) => ({
          product_id: Number(item.product_id),

          customer_id:
            item.stock_owner === "CUSTOMER"
              ? Number(item.stock_customer_id)
              : null,

          quantity: Number(item.quantity),

          unit_price: Number(item.unit_price),
        })),
      };

      if (editing) {
        await updateDistribution(editing.distribution_id, data);
      } else {
        await createDistribution(data);
      }

      const response = await getDistributions();

      setRecords(response.data);

      setIsOpen(false);
    } catch (err) {
      console.log(err);

      setError(err.response?.data?.message || "Server Error");
    }
  };

  // =====================================
  // RETURN
  // =====================================

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-5xl max-h-[95vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* ================= HEADER ================= */}
        <div className="sticky top-0 z-10 border-b bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                {editing ? "Edit Distribution" : "Add Distribution"}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Add customer, invoice and finished goods details
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg px-3 py-2 text-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            >
              ✕
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {/* ================= ERROR ================= */}
          {error && (
            <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <span className="font-semibold">Error:</span>
              {error}
            </div>
          )}

          {/* ================= DISTRIBUTION DETAILS ================= */}
          <div className="mb-7 rounded-xl border border-gray-200 bg-gray-50 p-5">
            <div className="mb-4">
              <h3 className="font-semibold text-gray-800">
                Distribution Details
              </h3>
              <p className="text-sm text-gray-500">
                Select the customer and enter distribution information
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* CUSTOMER */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Customer <span className="text-red-500">*</span>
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
                        (option) =>
                          String(option.value) === String(formData.customer_id),
                      ) || null
                  }
                  onChange={(selected) => {
                    setFormData((prev) => ({
                      ...prev,
                      customer_id: selected ? selected.value : "",
                    }));
                  }}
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
                  Distribution Date <span className="text-red-500">*</span>
                </label>

                <input
                  type="date"
                  name="distribution_date"
                  value={formData.distribution_date}
                  onChange={handleChange}
                  className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition
                  focus:border-blue-500 focus:ring-2 focus:ring-blue-100
                  ${
                    errors.distribution_date
                      ? "border-red-400"
                      : "border-gray-300"
                  }`}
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
                  placeholder="e.g. INV-001"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          </div>

          {/* ================= ITEMS HEADER ================= */}
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">
                Distribution Items
              </h3>
              <p className="text-sm text-gray-500">
                Select stock owner, size and product
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
              {items.length} {items.length === 1 ? "Item" : "Items"}
            </span>
          </div>

          {/* ================= ITEMS ================= */}
          <div className="space-y-4">
            {items.map((item, index) => {
              const ownerProducts = finishedGoods.filter(
                (stock) => stock.owner_type === item.stock_owner,
              );

              const availableSizes = [
                ...new Set(ownerProducts.map((stock) => stock.size)),
              ].filter(Boolean);

              const availableProducts = ownerProducts.filter(
                (stock) => String(stock.size) === String(item.stock_size),
              );

              return (
                <div
                  key={index}
                  className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-gray-300"
                >
                  {/* ITEM HEADER */}
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                        {index + 1}
                      </div>

                      <div>
                        <h4 className="font-semibold text-gray-800">
                          Product Item
                        </h4>
                        <p className="text-xs text-gray-500">
                          Select stock and quantity
                        </p>
                      </div>
                    </div>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow(index)}
                        className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2 size={16} />
                        Remove
                      </button>
                    )}
                  </div>

                  {/* ================= ROW 1 ================= */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* OWNER */}
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Stock Owner <span className="text-red-500">*</span>
                      </label>

                      <select
                        value={item.stock_owner}
                        onChange={(e) =>
                          handleItemChange(index, "stock_owner", e.target.value)
                        }
                        className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition
                        focus:border-blue-500 focus:ring-2 focus:ring-blue-100
                        ${
                          errors[`owner_${index}`]
                            ? "border-red-400"
                            : "border-gray-300"
                        }`}
                      >
                        <option value="">Select stock owner</option>
                        <option value="COMPANY">Company</option>
                        <option value="CUSTOMER">Customer</option>
                      </select>

                      {errors[`owner_${index}`] && (
                        <p className="mt-1 text-xs text-red-500">
                          {errors[`owner_${index}`]}
                        </p>
                      )}
                    </div>

                    {/* SIZE */}
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Size
                      </label>

                      <select
                        value={item.stock_size}
                        onChange={(e) =>
                          handleItemChange(index, "stock_size", e.target.value)
                        }
                        disabled={!item.stock_owner}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="">Select size</option>

                        {availableSizes.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* ================= PRODUCT ================= */}
                  <div className="mt-4">
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Product <span className="text-red-500">*</span>
                    </label>

                    <Select
                      options={availableProducts.map((p) => ({
                        value: p.product_id,
                        label: `${p.product_name} | ${p.size} | ${p.owner_name}`,
                        product: p,
                      }))}
                      value={
                        availableProducts
                          .map((p) => ({
                            value: p.product_id,
                            label: `${p.product_name} | ${p.size} | ${p.owner_name}`,
                            product: p,
                          }))
                          .find(
                            (option) =>
                              String(option.value) === String(item.product_id),
                          ) || null
                      }
                      onChange={(selected) => {
                        handleItemChange(
                          index,
                          "product_id",
                          selected ? selected.value : "",
                        );
                      }}
                      placeholder={
                        !item.stock_owner
                          ? "Select stock owner first..."
                          : !item.stock_size
                            ? "Select size first..."
                            : "Search product..."
                      }
                      isSearchable
                      isClearable
                      isDisabled={!item.stock_owner || !item.stock_size}
                      className="text-sm"
                      classNamePrefix="product-select"
                      noOptionsMessage={() => "No products available"}
                    />

                    {errors[`product_${index}`] && (
                      <p className="mt-1 text-xs text-red-500">
                        {errors[`product_${index}`]}
                      </p>
                    )}
                  </div>

                  {/* ================= QTY + PRICE ================= */}
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* QTY */}
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Quantity <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="number"
                        min="1"
                        placeholder="Enter quantity"
                        value={item.quantity}
                        onChange={(e) =>
                          handleItemChange(index, "quantity", e.target.value)
                        }
                        className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${
                          errors[`quantity_${index}`]
                            ? "border-red-400"
                            : "border-gray-300"
                        }`}
                      />

                      {errors[`quantity_${index}`] && (
                        <p className="mt-1 text-xs text-red-500">
                          {errors[`quantity_${index}`]}
                        </p>
                      )}
                    </div>

                    {/* PRICE */}
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Unit Price <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Enter unit price"
                        value={item.unit_price}
                        onChange={(e) =>
                          handleItemChange(index, "unit_price", e.target.value)
                        }
                        className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${
                          errors[`price_${index}`]
                            ? "border-red-400"
                            : "border-gray-300"
                        }`}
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

          {/* ================= ADD PRODUCT ================= */}
          <button
            type="button"
            onClick={addRow}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50 py-3 text-sm font-semibold text-blue-700 transition hover:border-blue-500 hover:bg-blue-100"
          >
            <span className="text-lg">+</span>
            Add Another Product
          </button>

          {/* ================= REMARKS ================= */}
          <div className="mt-6">
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Remarks
            </label>

            <textarea
              name="remarks"
              value={formData.remarks}
              onChange={handleChange}
              rows={3}
              placeholder="Enter any additional notes..."
              className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* ================= FOOTER ================= */}
          <div className="mt-7 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg border border-gray-300 bg-white px-6 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-7 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300"
            >
              {editing ? "Update Distribution" : "Save Distribution"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
