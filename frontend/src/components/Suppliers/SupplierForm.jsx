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

  useEffect(() => {
    if (editingSupplier) {
      setFormData({
        ...editingSupplier,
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
  }, [editingSupplier]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: name === "is_active" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingSupplier) {
        await updateSupplier(editingSupplier.supplier_id, formData);
      } else {
        await createSupplier(formData);
      }

      refresh();
      setEditingSupplier(null);
      setIsOpen(false);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
      <div className="bg-white p-6 rounded-xl w-full max-w-lg">
        <h2 className="text-xl font-bold mb-4">
          {editingSupplier ? "Edit Supplier" : "Add Supplier"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            name="supplier_name"
            value={formData.supplier_name}
            onChange={handleChange}
            placeholder="Supplier Name"
            className="w-full border p-2 rounded"
            required
          />

          <input
            name="contact_person"
            value={formData.contact_person}
            onChange={handleChange}
            placeholder="Contact Person"
            className="w-full border p-2 rounded"
          />

          <input
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="Phone"
            className="w-full border p-2 rounded"
          />

          <input
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Email"
            className="w-full border p-2 rounded"
          />

          <input
            type="text"
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="Address"
            className="w-full border p-2 rounded"
          />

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
