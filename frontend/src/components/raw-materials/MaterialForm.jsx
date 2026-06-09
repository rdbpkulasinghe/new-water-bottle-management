import { useState, useEffect } from "react";
import { createMaterial, updateMaterial } from "../../api/materialApi";

export default function MaterialForm({
  setIsOpen,
  editingMaterial,
  setEditingMaterial,
  refresh,
}) {
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    quantity: "",
    unit_price: "",
    supplier: "",
    received_date: "",
    description: "",
  });

  // ======================
  // FILL DATA WHEN EDITING
  // ======================
  useEffect(() => {
    if (editingMaterial) {
      setFormData({
        name: editingMaterial.name || "",
        category: editingMaterial.category || "",
        quantity: editingMaterial.quantity || "",
        unit_price: editingMaterial.unit_price || "",
        supplier: editingMaterial.supplier || "",
        received_date: editingMaterial.received_date
          ? editingMaterial.received_date.split("T")[0]
          : "",
        description: editingMaterial.description || "",
      });
    }
  }, [editingMaterial]);

  // ======================
  // HANDLE CHANGE
  // ======================
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // ======================
  // SUBMIT (ADD / UPDATE)
  // ======================
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingMaterial) {
        // UPDATE
        await updateMaterial(editingMaterial.id, formData);
      } else {
        // CREATE
        await createMaterial(formData);
      }

      refresh(); // reload table
      setIsOpen(false);
      setEditingMaterial(null);
    } catch (error) {
      console.log("Form error:", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-lg rounded-2xl p-6">
        <h2 className="text-2xl font-bold mb-6">
          {editingMaterial ? "Edit Material" : "Add Material"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            name="name"
            placeholder="Material Name"
            className="w-full border p-3 rounded-xl"
            value={formData.name}
            onChange={handleChange}
            required
          />

          <input
            type="text"
            name="category"
            placeholder="Category"
            className="w-full border p-3 rounded-xl"
            value={formData.category}
            onChange={handleChange}
            required
          />

          <input
            type="number"
            name="quantity"
            placeholder="Quantity"
            className="w-full border p-3 rounded-xl"
            value={formData.quantity}
            onChange={handleChange}
            required
          />

          <input
            type="number"
            step="0.01"
            name="unit_price"
            placeholder="Unit Price"
            className="w-full border p-3 rounded-xl"
            value={formData.unit_price}
            onChange={handleChange}
            required
          />

          <input
            type="text"
            name="supplier"
            placeholder="Supplier"
            className="w-full border p-3 rounded-xl"
            value={formData.supplier}
            onChange={handleChange}
          />

          <input
            type="date"
            name="received_date"
            className="w-full border p-3 rounded-xl"
            value={formData.received_date}
            onChange={handleChange}
          />

          <textarea
            name="description"
            placeholder="Description"
            className="w-full border p-3 rounded-xl"
            value={formData.description}
            onChange={handleChange}
          />

          {/* BUTTONS */}
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setEditingMaterial(null);
              }}
              className="bg-gray-300 px-5 py-2 rounded-xl"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bg-blue-900 text-white px-5 py-2 rounded-xl"
            >
              {editingMaterial ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
