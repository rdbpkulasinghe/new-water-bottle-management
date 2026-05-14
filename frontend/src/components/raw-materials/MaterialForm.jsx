import { useState } from "react";

export default function MaterialForm({
  setIsOpen,
  materials,
  setMaterials,
  editingMaterial,
  setEditingMaterial,
}) {
  const [formData, setFormData] = useState(
    editingMaterial || {
      name: "",
      category: "",
      quantity: "",
      supplier: "",
      price: "",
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

    if (editingMaterial) {
      const updatedMaterials = materials.map((material) =>
        material.id === editingMaterial.id
          ? {
              ...formData,
              id: editingMaterial.id,
            }
          : material,
      );

      setMaterials(updatedMaterials);

      setEditingMaterial(null);
    } else {
      const newMaterial = {
        id: Date.now(),
        ...formData,
      };

      setMaterials([...materials, newMaterial]);
    }

    setIsOpen(false);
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
            onChange={handleChange}
          />

          <input
            type="text"
            name="category"
            placeholder="Category"
            className="w-full border p-3 rounded-xl"
            onChange={handleChange}
          />

          <input
            type="number"
            name="quantity"
            placeholder="Quantity"
            className="w-full border p-3 rounded-xl"
            onChange={handleChange}
          />

          <input
            type="text"
            name="supplier"
            placeholder="Supplier"
            className="w-full border p-3 rounded-xl"
            onChange={handleChange}
          />

          <input
            type="number"
            name="price"
            placeholder="Price"
            className="w-full border p-3 rounded-xl"
            onChange={handleChange}
          />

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
