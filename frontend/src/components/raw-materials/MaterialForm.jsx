import { useEffect, useState } from "react";

import {
  createMaterial,
  updateMaterial,
  getMaterialTypes,
  getSizesByType,
  getMaterialNames,
} from "../../api/materialApi";

import { getCustomers } from "../../api/customerApi";

import Select from "react-select";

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
  const [customers, setCustomers] = useState([]);

  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    supplier_id: "",
    material_type_id: "",
    material_size_id: "",
    material_name_id: "",
    unit: "",
    unit_price: "",
    owner: "COMPANY",
    customer_id: "",
  });

  // Load Material Types
  useEffect(() => {
    const loadTypes = async () => {
      try {
        const res = await getMaterialTypes();
        setTypes(res.data);
      } catch (err) {
        console.log(err);
      }
    };

    loadTypes();
  }, []);

  // Load Customers
  useEffect(() => {
    const loadCustomers = async () => {
      try {
        const res = await getCustomers();

        console.log("CUSTOMERS API:", res.data);

        setCustomers(res.data);
      } catch (err) {
        console.log("CUSTOMER ERROR:", err);
      }
    };

    loadCustomers();
  }, []);

  // Load Sizes
  useEffect(() => {
    if (formData.material_type_id) {
      const loadSizes = async () => {
        try {
          const res = await getSizesByType(formData.material_type_id);

          setSizes(res.data);
        } catch (err) {
          console.log(err);
        }
      };

      loadSizes();
    } else {
      setSizes([]);
    }
  }, [formData.material_type_id]);

  // Load Names
  useEffect(() => {
    if (formData.material_type_id && formData.material_size_id) {
      const loadNames = async () => {
        try {
          const res = await getMaterialNames(
            formData.material_type_id,
            formData.material_size_id,
          );

          setNames(res.data);
        } catch (err) {
          console.log(err);
        }
      };

      loadNames();
    } else {
      setNames([]);
    }
  }, [formData.material_type_id, formData.material_size_id]);

  // Edit Material
  useEffect(() => {
    if (editingMaterial) {
      setFormData({
        supplier_id: editingMaterial.supplier_id || "",

        material_type_id: editingMaterial.material_type_id || "",

        material_size_id: editingMaterial.material_size_id || "",

        material_name_id: editingMaterial.material_name_id || "",

        unit: editingMaterial.unit || "",

        unit_price: editingMaterial.unit_price || "",

        owner: editingMaterial.customer_id ? "CUSTOMER" : "COMPANY",

        customer_id: editingMaterial.customer_id || "",
      });
    }
  }, [editingMaterial]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  const validateForm = () => {
    let newErrors = {};

    if (!formData.supplier_id) {
      newErrors.supplier_id = "Supplier is required";
    }

    if (!formData.material_type_id) {
      newErrors.material_type_id = "Material type is required";
    }

    if (!formData.material_size_id) {
      newErrors.material_size_id = "Material size is required";
    }

    if (!formData.material_name_id) {
      newErrors.material_name_id = "Material name is required";
    }

    if (!formData.unit) {
      newErrors.unit = "Unit is required";
    }

    if (!formData.unit_price) {
      newErrors.unit_price = "Price is required";
    } else if (Number(formData.unit_price) <= 0) {
      newErrors.unit_price = "Price must be greater than 0";
    }

    if (formData.owner === "CUSTOMER" && !formData.customer_id) {
      newErrors.customer_id = "Customer is required";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    try {
      const payload = {
        ...formData,

        customer_id: formData.owner === "COMPANY" ? null : formData.customer_id,
      };

      if (editingMaterial) {
        await updateMaterial(editingMaterial.material_id, payload);
      } else {
        await createMaterial(payload);
      }

      refresh();

      setIsOpen(false);

      setEditingMaterial(null);
    } catch (err) {
      setError(err.response?.data?.message || "Server Error");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-lg p-6 rounded-2xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-5">
          {editingMaterial ? "Edit Material" : "Add Material"}
        </h2>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Supplier */}
          <div>
            <select
              name="supplier_id"
              value={formData.supplier_id}
              onChange={handleChange}
              className={`w-full border p-3 rounded-xl ${
                errors.supplier_id ? "border-red-500" : ""
              }`}
            >
              <option value="">Select Supplier</option>

              {suppliers.map((s) => (
                <option key={s.supplier_id} value={s.supplier_id}>
                  {s.supplier_name}
                </option>
              ))}
            </select>

            {errors.supplier_id && (
              <p className="text-red-500 text-sm">{errors.supplier_id}</p>
            )}
          </div>

          {/* Owner Type */}
          <div>
            <label className="text-sm font-medium">Material Owner</label>

            <select
              name="owner"
              value={formData.owner}
              onChange={handleChange}
              className="w-full border p-3 rounded-xl"
            >
              <option value="COMPANY">Company</option>

              <option value="CUSTOMER">Customer</option>
            </select>
          </div>

          {/* Customer */}
          {formData.owner === "CUSTOMER" && (
            <div>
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
                <p className="text-red-500 text-sm">{errors.customer_id}</p>
              )}
            </div>
          )}

          {/* Type */}
          <div>
            <select
              name="material_type_id"
              value={formData.material_type_id}
              onChange={handleChange}
              className={`w-full border p-3 rounded-xl ${
                errors.material_type_id ? "border-red-500" : ""
              }`}
            >
              <option value="">Select Type</option>

              {types.map((t) => (
                <option key={t.material_type_id} value={t.material_type_id}>
                  {t.material_type_name}
                </option>
              ))}
            </select>

            {errors.material_type_id && (
              <p className="text-red-500 text-sm">{errors.material_type_id}</p>
            )}
          </div>

          {/* Size */}
          <div>
            <select
              name="material_size_id"
              value={formData.material_size_id}
              onChange={handleChange}
              className={`w-full border p-3 rounded-xl ${
                errors.material_size_id ? "border-red-500" : ""
              }`}
            >
              <option value="">Select Size</option>

              {sizes.map((s) => (
                <option key={s.material_size_id} value={s.material_size_id}>
                  {s.size_name}
                </option>
              ))}
            </select>

            {errors.material_size_id && (
              <p className="text-red-500 text-sm">{errors.material_size_id}</p>
            )}
          </div>

          {/* Material Name */}
          <div>
            <select
              name="material_name_id"
              value={formData.material_name_id}
              onChange={handleChange}
              className={`w-full border p-3 rounded-xl ${
                errors.material_name_id ? "border-red-500" : ""
              }`}
            >
              <option value="">Select Material Name</option>

              {names.map((n) => (
                <option key={n.material_name_id} value={n.material_name_id}>
                  {n.material_name}
                </option>
              ))}
            </select>

            {errors.material_name_id && (
              <p className="text-red-500 text-sm">{errors.material_name_id}</p>
            )}
          </div>

          {/* Unit */}
          <select
            name="unit"
            value={formData.unit}
            onChange={handleChange}
            className={`w-full border p-3 rounded-xl ${
              errors.unit ? "border-red-500" : ""
            }`}
          >
            <option value="">Select Unit</option>

            <option value="pcs">pcs</option>

            <option value="kg">kg</option>
          </select>

          {errors.unit && <p className="text-red-500 text-sm">{errors.unit}</p>}

          {/* Price */}
          <input
            name="unit_price"
            type="number"
            placeholder="Price"
            value={formData.unit_price}
            onChange={handleChange}
            className={`w-full border p-3 rounded-xl ${
              errors.unit_price ? "border-red-500" : ""
            }`}
          />

          {errors.unit_price && (
            <p className="text-red-500 text-sm">{errors.unit_price}</p>
          )}

          {/* Buttons */}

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
