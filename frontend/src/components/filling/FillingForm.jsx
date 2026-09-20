import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { createFilling, updateFilling } from "../../api/fillingApi";
import { getCustomers } from "../../api/customerApi";
import { getProducts } from "../../api/productApi";

import Select from "react-select";

export default function FillingForm({
  setIsOpen,
  loadFillings,
  editing = null,
}) {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  const [formData, setFormData] = useState({
    customer_id: "",
    product_id: "",
    quantity: "",
    filling_date: new Date().toISOString().split("T")[0],
    remarks: "",
  });

  // ================================
  // LOAD CUSTOMERS + PRODUCTS
  // ================================
  useEffect(() => {
    const loadFormData = async () => {
      try {
        setLoadingData(true);

        const [customerRes, productRes] = await Promise.all([
          getCustomers(),
          getProducts(),
        ]);

        setCustomers(Array.isArray(customerRes.data) ? customerRes.data : []);

        setProducts(
          Array.isArray(productRes.data)
            ? productRes.data.filter(
                (product) =>
                  Number(product.status) === 1 &&
                  String(product.size).trim().toLowerCase() === "19l",
              )
            : [],
        );
      } catch (error) {
        console.error("Load filling form data error:", error);

        setCustomers([]);
        setProducts([]);
      } finally {
        setLoadingData(false);
      }
    };

    loadFormData();
  }, []);

  // ================================
  // SET EDIT DATA
  // ================================
  useEffect(() => {
    if (editing) {
      setFormData({
        customer_id: editing.customer_id ?? "",
        product_id: editing.product_id ?? "",
        quantity: editing.quantity ?? "",
        filling_date:
          editing.filling_date?.split("T")[0] ||
          new Date().toISOString().split("T")[0],
        remarks: editing.remarks || "",
      });
    } else {
      resetForm();
    }
  }, [editing]);

  // ================================
  // RESET FORM
  // ================================
  const resetForm = () => {
    setFormData({
      customer_id: "",
      product_id: "",
      quantity: "",
      filling_date: new Date().toISOString().split("T")[0],
      remarks: "",
    });
  };

  // ================================
  // HANDLE INPUT
  // ================================
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // ================================
  // SUBMIT
  // ================================
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.customer_id) {
      alert("Please select a customer.");
      return;
    }

    if (!formData.product_id) {
      alert("Please select a bottle size.");
      return;
    }

    if (!formData.quantity || Number(formData.quantity) <= 0) {
      alert("Please enter a valid quantity.");
      return;
    }

    if (!formData.filling_date) {
      alert("Please select filling date.");
      return;
    }

    try {
      setLoading(true);

      const payload = {
        customer_id: Number(formData.customer_id),
        product_id: Number(formData.product_id),
        quantity: Number(formData.quantity),
        filling_date: formData.filling_date,
        remarks: formData.remarks.trim() || null,
      };

      console.log("Filling Payload:", payload);

      // ================================
      // UPDATE
      // ================================
      if (editing) {
        await updateFilling(editing.filling_id, payload);
      }

      // ================================
      // CREATE
      // ================================
      else {
        await createFilling(payload);
      }

      // ================================
      // REFRESH TABLE
      // ================================
      await loadFillings();

      // ================================
      // CLOSE MODAL
      // ================================
      setIsOpen();
    } catch (error) {
      console.error("Filling save error:", error);

      alert(error?.response?.data?.message || "Failed to save filling record");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-xl overflow-hidden rounded-xl bg-white shadow-xl">
        {/* HEADER */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">
              {editing ? "Edit Filling" : "Add Filling"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Customer empty bottle filling details
            </p>
          </div>

          <button
            type="button"
            onClick={setIsOpen}
            disabled={loading}
            className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* FORM */}
        <form onSubmit={handleSubmit} className="space-y-5 p-6">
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
              placeholder={
                loadingData ? "Loading customers..." : "Search customer..."
              }
              isSearchable
              isClearable
              isDisabled={loading || loadingData}
            />

            {!loadingData && customers.length === 0 && (
              <p className="mt-1 text-xs text-red-500">
                No customers available.
              </p>
            )}
          </div>

          {/* BOTTLE SIZE */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Bottle Size <span className="text-red-500">*</span>
            </label>

            <select
              name="product_id"
              value={formData.product_id}
              onChange={handleChange}
              required
              disabled={loading || loadingData}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
            >
              <option value="">
                {loadingData ? "Loading bottle sizes..." : "Select Bottle Size"}
              </option>

              {products
                .filter((product) => Number(product.status) === 1)
                .map((product) => (
                  <option key={product.product_id} value={product.product_id}>
                    {product.size}
                  </option>
                ))}
            </select>

            {!loadingData && products.length === 0 && (
              <p className="mt-1 text-xs text-red-500">
                No bottle sizes available.
              </p>
            )}
          </div>

          {/* QUANTITY */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Empty Bottle Quantity <span className="text-red-500">*</span>
            </label>

            <input
              type="number"
              name="quantity"
              min="1"
              step="1"
              value={formData.quantity}
              onChange={handleChange}
              placeholder="Enter quantity"
              required
              disabled={loading}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
            />
          </div>

          {/* DATE */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Filling Date <span className="text-red-500">*</span>
            </label>

            <input
              type="date"
              name="filling_date"
              value={formData.filling_date}
              onChange={handleChange}
              required
              disabled={loading}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
            />
          </div>

          {/* REMARKS */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Remarks
            </label>

            <textarea
              name="remarks"
              value={formData.remarks}
              onChange={handleChange}
              placeholder="Enter remarks..."
              rows={3}
              disabled={loading}
              className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
            />
          </div>

          {/* BUTTONS */}
          <div className="flex justify-end gap-3 border-t pt-5">
            <button
              type="button"
              onClick={setIsOpen}
              disabled={loading}
              className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading || loadingData}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading
                ? "Saving..."
                : editing
                  ? "Update Filling"
                  : "Save Filling"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
