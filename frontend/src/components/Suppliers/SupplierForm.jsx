import { useEffect, useState } from "react";
import { createSupplier, updateSupplier } from "../../api/supplierApi";

export default function SupplierForm({
  setIsOpen,
  editingSupplier,
  setEditingSupplier,
  refresh,
}) {
  const [formData, setFormData] = useState({
    supplier_name: "",
    contact_person: "",
    phone: "",
    email: "",
    address: "",
    is_active: 1,
  });

  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (editingSupplier) {
      setFormData({
        supplier_name: editingSupplier.supplier_name || "",
        contact_person: editingSupplier.contact_person || "",
        phone: editingSupplier.phone || "",
        email: editingSupplier.email || "",
        address: editingSupplier.address || "",
        is_active: Number(editingSupplier.is_active),
      });
    } else {
      setFormData({
        supplier_name: "",
        contact_person: "",
        phone: "",
        email: "",
        address: "",
        is_active: 1,
      });
    }

    setErrors({});
    setError("");
  }, [editingSupplier]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: name === "is_active" ? Number(value) : value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  const validate = () => {
    let newErrors = {};

    if (!formData.supplier_name.trim()) {
      newErrors.supplier_name = "Supplier name is required";
    }

    if (!formData.contact_person.trim()) {
      newErrors.contact_person = "Contact person is required";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (!/^[0-9]{10}$/.test(formData.phone)) {
      newErrors.phone = "Phone number must contain 10 digits";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (
      !/^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(formData.email)
    ) {
      newErrors.email = "Invalid email address";
    }

    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const validationErrors = validate();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      if (editingSupplier) {
        await updateSupplier(editingSupplier.supplier_id, formData);
      } else {
        await createSupplier(formData);
      }

      refresh();
      setEditingSupplier(null);
      setIsOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || "Server Error");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
      <div className="bg-white p-6 rounded-xl w-full max-w-lg">
        <h2 className="text-xl font-bold mb-4">
          {editingSupplier ? "Edit Supplier" : "Add Supplier"}
        </h2>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <input
              name="supplier_name"
              value={formData.supplier_name}
              onChange={handleChange}
              placeholder="Supplier Name"
              className="w-full border p-2 rounded"
            />
            {errors.supplier_name && (
              <p className="text-red-600 text-sm mt-1">
                {errors.supplier_name}
              </p>
            )}
          </div>

          <div>
            <input
              name="contact_person"
              value={formData.contact_person}
              onChange={handleChange}
              placeholder="Contact Person"
              className="w-full border p-2 rounded"
            />
            {errors.contact_person && (
              <p className="text-red-600 text-sm mt-1">
                {errors.contact_person}
              </p>
            )}
          </div>

          <div>
            <input
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Phone"
              className="w-full border p-2 rounded"
            />
            {errors.phone && (
              <p className="text-red-600 text-sm mt-1">
                {errors.phone}
              </p>
            )}
          </div>

          <div>
            <input
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Email"
              className="w-full border p-2 rounded"
            />
            {errors.email && (
              <p className="text-red-600 text-sm mt-1">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              placeholder="Address"
              className="w-full border p-2 rounded"
            />
            {errors.address && (
              <p className="text-red-600 text-sm mt-1">
                {errors.address}
              </p>
            )}
          </div>

          <select
            name="is_active"
            value={formData.is_active}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value={1}>Active</option>
            <option value={0}>Inactive</option>
          </select>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setEditingSupplier(null);
                setIsOpen(false);
              }}
              className="px-4 py-2 bg-gray-400 text-white rounded"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="px-4 py-2 bg-blue-900 text-white rounded"
            >
              {editingSupplier ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}