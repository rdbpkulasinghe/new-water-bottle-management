import { useEffect, useState } from "react";
import {
  createMaterial,
  updateMaterial,
  getMaterialTypes,
  getSizesByType,
  getMaterialNames,
} from "../../api/materialApi";

export default function MaterialForm({
  setIsOpen,
  editingMaterial,
  setEditingMaterial,
  refresh,
  suppliers,
}) {
  const [types, setTypes] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [names, setNames] = useState([]);

  const [formData, setFormData] = useState({
    supplier_id: "",
    material_type_id: "",
    material_size_id: "",
    material_name_id: "",
    unit: "",
    unit_price: "",
  });

  // LOAD TYPES
  useEffect(() => {
    const loadTypes = async () => {
      const res = await getMaterialTypes();
      setTypes(res.data);
    };
    loadTypes();
  }, []);

  // LOAD SIZES
  useEffect(() => {
    if (formData.material_type_id) {
      const loadSizes = async () => {
        const res = await getSizesByType(formData.material_type_id);
        setSizes(res.data);
      };
      loadSizes();
    } else {
      setSizes([]);
    }
  }, [formData.material_type_id]);

useEffect(() => {
  if (formData.material_type_id && formData.material_size_id) {
    const loadNames = async () => {
      const res = await getMaterialNames(
        formData.material_type_id,
        formData.material_size_id
      );
      setNames(res.data);
    };

    loadNames();
  } else {
    setNames([]);
  }
}, [formData.material_type_id, formData.material_size_id]);
// LOAD NAMES
  useEffect(() => {
    if (editingMaterial) {
      setFormData({
        supplier_id: editingMaterial.supplier_id || "",
        material_type_id: editingMaterial.material_type_id || "",
        material_size_id: editingMaterial.material_size_id || "",
        material_name_id: editingMaterial.material_name_id || "",
        unit: editingMaterial.unit || "",
        unit_price: editingMaterial.unit_price || "",
      });
    }
  }, [editingMaterial]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (editingMaterial) {
      await updateMaterial(editingMaterial.material_id, formData);
    } else {
      await createMaterial(formData);
    }

    refresh();
    setIsOpen(false);
    setEditingMaterial(null);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-lg p-6 rounded-2xl">
        <h2 className="text-xl font-bold mb-5">
          {editingMaterial ? "Edit Material" : "Add Material"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* SUPPLIER */}
          <select
            name="supplier_id"
            value={formData.supplier_id}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
          >
            <option value="">Select Supplier</option>
            {suppliers.map((s) => (
              <option key={s.supplier_id} value={s.supplier_id}>
                {s.supplier_name}
              </option>
            ))}
          </select>

          {/* TYPE */}
          <select
            name="material_type_id"
            value={formData.material_type_id}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
          >
            <option value="">Select Type</option>
            {types.map((t) => (
              <option key={t.material_type_id} value={t.material_type_id}>
                {t.material_type_name}
              </option>
            ))}
          </select>

          {/* SIZE */}
          <select
            name="material_size_id"
            value={formData.material_size_id}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
          >
            <option value="">Select Size</option>
            {sizes.map((s) => (
              <option key={s.material_size_id} value={s.material_size_id}>
                {s.size_name}
              </option>
            ))}
          </select>

          <select
            name="material_name_id"
            value={formData.material_name_id}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
          >
            <option value="">Select Material Name</option>
            {names.map((n) => (
              <option key={n.material_name_id} value={n.material_name_id}>
                {n.material_name}
              </option>
            ))}
          </select>

             {/* UNIT */}
          <select
            name="unit"
            value={formData.unit}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
          >
            <option value="">Select Unit</option>
            <option value="pcs">pcs</option>
            <option value="kg">kg</option>
          </select>

          {/* PRICE */}
          <input
            name="unit_price"
            type="number"
            placeholder="Price"
            value={formData.unit_price}
            onChange={handleChange}
            className="w-full border p-3 rounded-xl"
          />

          {/* BUTTONS */}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setEditingMaterial(null);
              }}
              className="px-4 py-2 bg-gray-300 rounded-xl"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="px-4 py-2 bg-blue-900 text-white rounded-xl"
            >
              {editingMaterial ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
