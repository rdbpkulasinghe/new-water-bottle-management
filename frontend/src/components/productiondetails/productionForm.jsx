import { useEffect, useState } from "react";

export default function ProductionForm({
  setIsOpen,
  materials,
  setMaterials,
  editingMaterial,
  setEditingMaterial,
}) {
  const [formData, setFormData] = useState({
    materialType: "",
    bottleSize: "",
    labelType: "",
    lidType: "",
    handleType: "",
    quantity: "",
    supplier: "",
    price: "",
  });

  // Load editing data
  useEffect(() => {
    if (editingMaterial) {
      setFormData(editingMaterial);
    }
  }, [editingMaterial]);

  // Material Options
  const bottleSizes = ["500ml", "1L", "1.5L", "5L", "19L"];

  const labelTypes = [
    "Company Label",
    "Customer Label - 5L",
    "Customer Label - 19L",
  ];

  const lidTypes = [
    "White Lid",
    "Blue Lid",
    "Red Lid",
    "19L Cap",
  ];

  const handleTypes = [
    "Plastic Handle",
    "Heavy Handle",
    "5L Handle",
    "19L Handle",
  ];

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
          : material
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
          {/* Material Type */}
          <select
            name="materialType"
            value={formData.materialType}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
            required
          >
            <option value="">Select Material Type</option>
            <option value="Bottle">Bottle</option>
            <option value="Label">Label</option>
            <option value="Lid">Lid</option>
            <option value="Handle">Handle</option>
          </select>

          {/* Bottle Size */}
          <select
            name="bottleSize"
            value={formData.bottleSize}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
          >
            <option value="">Select Bottle Size</option>

            {bottleSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>

          {/* Label Type */}
          <select
            name="labelType"
            value={formData.labelType}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
          >
            <option value="">Select Label Type</option>

            {labelTypes.map((label) => (
              <option key={label} value={label}>
                {label}
              </option>
            ))}
          </select>

          {/* Lid Type */}
          <select
            name="lidType"
            value={formData.lidType}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
          >
            <option value="">Select Lid Type</option>

            {lidTypes.map((lid) => (
              <option key={lid} value={lid}>
                {lid}
              </option>
            ))}
          </select>

          {/* Handle Type */}
          <select
            name="handleType"
            value={formData.handleType}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
          >
            <option value="">Select Handle Type</option>

            {handleTypes.map((handle) => (
              <option key={handle} value={handle}>
                {handle}
              </option>
            ))}
          </select>

          {/* Quantity */}
          <input
            type="number"
            name="quantity"
            placeholder="Quantity"
            value={formData.quantity}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
          />

          {/* Supplier */}
          <input
            type="text"
            name="supplier"
            placeholder="Supplier"
            value={formData.supplier}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
          />

          {/* Price */}
          <input
            type="number"
            name="price"
            placeholder="Price"
            value={formData.price}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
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