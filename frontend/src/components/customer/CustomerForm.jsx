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

  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (editingCustomer) {
      setFormData({
        customer_name: editingCustomer.customer_name || "",
        contact_person: editingCustomer.contact_person || "",
        phone: editingCustomer.phone || "",
        email: editingCustomer.email || "",
        address: editingCustomer.address || "",
      });
    } else {
      setFormData({
        customer_name: "",
        contact_person: "",
        phone: "",
        email: "",
        address: "",
      });
    }
  }, [editingCustomer]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value,
    });

    setErrors({
      ...errors,
      [name]: "",
    });
  };

  const validateForm = () => {
    let newErrors = {};

    if (!formData.customer_name.trim()) {
      newErrors.customer_name = "Customer name is required";
    }

    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (!/^[0-9]{10}$/.test(formData.phone)) {
      newErrors.phone = "Phone must contain 10 digits";
    }

    if (formData.email.trim()) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = "Invalid email format";
      }
    }

    if (!formData.address.trim()) {
      newErrors.address = "Address is required";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);

      return;
    }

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
          {/* CUSTOMER NAME */}

          <input
            name="customer_name"
            value={formData.customer_name}
            onChange={handleChange}
            placeholder="Customer Name"
            className="w-full border p-2 rounded"
          />

          {errors.customer_name && (
            <p className="text-red-600 text-sm">{errors.customer_name}</p>
          )}

          {/* CONTACT PERSON */}

          <input
            name="contact_person"
            value={formData.contact_person}
            onChange={handleChange}
            placeholder="Contact Person"
            className="w-full border p-2 rounded"
          />

          {/* PHONE */}

          <input
            name="phone"
            value={formData.phone}
            onChange={handleChange}
            placeholder="Phone"
            type="text"
            className="w-full border p-2 rounded"
          />

          {errors.phone && (
            <p className="text-red-600 text-sm">{errors.phone}</p>
          )}

          {/* EMAIL */}

          <input
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Email"
            className="w-full border p-2 rounded"
          />

          {errors.email && (
            <p className="text-red-600 text-sm">{errors.email}</p>
          )}

          {/* ADDRESS */}

          <textarea
            name="address"
            value={formData.address}
            onChange={handleChange}
            placeholder="Address"
            className="w-full border p-2 rounded"
          />

          {errors.address && (
            <p className="text-red-600 text-sm">{errors.address}</p>
          )}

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
              {editingCustomer ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
