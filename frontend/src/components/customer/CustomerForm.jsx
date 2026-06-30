import { useEffect, useState } from "react";
import {
  createCustomer,
  updateCustomer,
  getCustomers,
} from "../../api/customerApi";

export default function CustomerForm({
  setIsOpen,
  setCustomers,
  editingCustomer,
  setEditingCustomer,
}) {
  const [formData, setFormData] = useState({
    customer_name: "",
    contact_person: "",
    phone: "",
    email: "",
    address: "",
  });

  const [error, setError] = useState("");

  useEffect(() => {
    if (editingCustomer) {
      setFormData(editingCustomer);
    }
  }, [editingCustomer]);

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
      if (editingCustomer) {
        await updateCustomer(editingCustomer.customer_id, formData);
      } else {
        await createCustomer(formData);
      }

      const res = await getCustomers();
      setCustomers(res.data);

      setIsOpen(false);
      setEditingCustomer(null);
    } catch (err) {
      setError(err.response?.data?.message || "Server Error");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center">
      <div className="bg-white p-6 rounded-xl w-[500px]">
        <h2 className="text-xl font-bold mb-4">
          {editingCustomer ? "Edit Customer" : "Add Customer"}
        </h2>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            name="customer_name"
            value={formData.customer_name}
            onChange={handleChange}
            placeholder="Customer Name"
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

          <textarea
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="Address"
            className="w-full border p-2 rounded"
          />

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setEditingCustomer(null);
              }}
              className="bg-gray-400 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>

            <button
              className="bg-blue-900 text-white px-4 py-2 rounded"
              type="submit"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
