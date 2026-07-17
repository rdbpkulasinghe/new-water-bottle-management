import { useEffect, useState } from "react";

import {
  createProduct,
  updateProduct,
  getProducts,
} from "../../api/productApi";

export default function ProductForm({
  setIsOpen,
  setProducts,
  editingProduct,
  setEditingProduct,
}) {
  const [formData, setFormData] = useState({
    product_name: "",
    size: "",
    status: 1,
  });

  const [error, setError] = useState("");

  useEffect(() => {
    if (editingProduct) {
      setFormData(editingProduct);
    } else {
      setFormData({
        product_name: "",
        size: "",
        status: 1,
      });
    }
  }, [editingProduct]);

  const handleChange = (e) => {
    setFormData({
      ...formData,

      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    try {
      if (editingProduct) {
        await updateProduct(editingProduct.product_id, formData);
      } else {
        await createProduct(formData);
      }

      const res = await getProducts();

      setProducts(res.data);

      setIsOpen(false);

      setEditingProduct(null);
    } catch (err) {
      setError(err.response?.data?.message || "Server Error");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center">
      <div className="bg-white p-6 rounded-xl w-[450px]">
        <h2 className="text-xl font-bold mb-4">
          {editingProduct ? "Edit Product" : "Add Product"}
        </h2>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            name="product_name"
            value={formData.product_name}
            onChange={handleChange}
            placeholder="Product Name"
            className="w-full border p-2 rounded"
            required
          />

          <input
            name="size"
            value={formData.size}
            onChange={handleChange}
            placeholder="Size (500ml)"
            className="w-full border p-2 rounded"
            required
          />

          <select
            name="status"
            value={formData.status}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value={1}>Active</option>

            <option value={0}>Inactive</option>
          </select>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);

                setEditingProduct(null);
              }}
              className="bg-gray-400 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bg-blue-900 text-white px-4 py-2 rounded"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
