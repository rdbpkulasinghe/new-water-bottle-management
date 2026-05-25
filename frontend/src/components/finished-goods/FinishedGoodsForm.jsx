import { useState } from "react";

export default function FinishedGoodsForm({
  setIsOpen,
  products,
  setProducts,
  editingProduct,
  setEditingProduct,
}) {
  const [formData, setFormData] = useState(
    editingProduct || {
      productName: "",
      batch: "",
      quantity: "",
      productionDate: "",
      status: "Available",
    },
  );

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editingProduct) {
      const updatedProducts = products.map((product) =>
        product.id === editingProduct.id
          ? {
              ...formData,
              id: editingProduct.id,
            }
          : product,
      );

      setProducts(updatedProducts);

      setEditingProduct(null);
    } else {
      const newProduct = {
        id: Date.now(),
        ...formData,
      };

      setProducts([...products, newProduct]);
    }

    setIsOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="bg-white w-full max-w-lg rounded-2xl p-6">
        <h2 className="text-2xl font-bold mb-6">
          {editingProduct ? "Edit Product" : "Add Product"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            name="productName"
            placeholder="Product Name"
            className="w-full border p-3 rounded-xl"
            value={formData.productName}
            onChange={handleChange}
          />

          <input
            type="text"
            name="batch"
            placeholder="Batch Number"
            className="w-full border p-3 rounded-xl"
            value={formData.batch}
            onChange={handleChange}
          />

          <input
            type="number"
            name="quantity"
            placeholder="Quantity"
            className="w-full border p-3 rounded-xl"
            value={formData.quantity}
            onChange={handleChange}
          />

          <input
            type="date"
            name="productionDate"
            className="w-full border p-3 rounded-xl"
            value={formData.productionDate}
            onChange={handleChange}
          />

          <select
            name="status"
            className="w-full border p-3 rounded-xl"
            value={formData.status}
            onChange={handleChange}
          >
            <option value="Available">Available</option>

            <option value="Low Stock">Low Stock</option>

            <option value="Out of Stock">Out of Stock</option>
          </select>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="bg-gray-300 px-5 py-2 rounded-xl"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bg-blue-900 text-white px-5 py-2 rounded-xl"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
