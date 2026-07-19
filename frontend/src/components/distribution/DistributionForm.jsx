import { useState } from "react";
import {
  createDistribution,
  getDistributions,
} from "../../api/distributionApi";
import { Trash2 } from "lucide-react";

export default function DistributionForm({
  setIsOpen,
  setRecords,
  customers,
  products,
}) {
  const [formData, setFormData] = useState({
    customer_id: "",
    distribution_date: "",
    book_invoice_no: "",
    remarks: "",
  });

  const [items, setItems] = useState([
    {
      product_id: "",
      quantity: "",
      unit_price: "",
    },
  ]);

  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");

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

  const handleItemChange = (index, field, value) => {
    const data = [...items];

    data[index][field] = value;

    setItems(data);

    setErrors({
      ...errors,
      [`${field}_${index}`]: "",
    });
  };

  const addRow = () => {
    setItems([
      ...items,
      {
        product_id: "",
        quantity: "",
        unit_price: "",
      },
    ]);
  };

  const removeRow = (index) => {
    if (items.length === 1) {
      return;
    }

    const data = [...items];

    data.splice(index, 1);

    setItems(data);
  };

  const validateForm = () => {
    let newErrors = {};

    if (!formData.customer_id) {
      newErrors.customer_id = "Customer is required";
    }

    if (!formData.distribution_date) {
      newErrors.distribution_date = "Date is required";
    }

    items.forEach((item, index) => {
      if (!item.product_id) {
        newErrors[`product_${index}`] = "Product is required";
      }

      if (!item.quantity || Number(item.quantity) <= 0) {
        newErrors[`quantity_${index}`] = "Quantity must be greater than 0";
      }

      if (!item.unit_price || Number(item.unit_price) <= 0) {
        newErrors[`unit_price_${index}`] = "Price must be greater than 0";
      }
    });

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
      await createDistribution({
        ...formData,

        customer_id: Number(formData.customer_id),

        items: items.map((item) => ({
          product_id: Number(item.product_id),

          quantity: Number(item.quantity),

          unit_price: Number(item.unit_price),
        })),
      });

      const response = await getDistributions();

      setRecords(response.data);

      setIsOpen(false);
    } catch (err) {
      console.log(err);

      setError(err.response?.data?.message || "Server Error");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center">
      <div className="bg-white p-5 w-[700px] rounded">
        <h2 className="text-xl font-bold mb-3">Add Distribution</h2>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* CUSTOMER */}

          <select
            name="customer_id"
            value={formData.customer_id}
            onChange={handleChange}
            className="border p-2 w-full mb-1"
          >
            <option value="">Select Customer</option>

            {customers.map((c) => (
              <option key={c.customer_id} value={c.customer_id}>
                {c.customer_name}
              </option>
            ))}
          </select>

          {errors.customer_id && (
            <p className="text-red-600 text-sm mb-2">{errors.customer_id}</p>
          )}

          {/* DATE */}

          <input
            type="date"
            name="distribution_date"
            value={formData.distribution_date}
            onChange={handleChange}
            className="border p-2 w-full mb-1"
          />

          {errors.distribution_date && (
            <p className="text-red-600 text-sm mb-2">
              {errors.distribution_date}
            </p>
          )}

          {/* Book invoice */}
          <input
            type="text"
            name="book_invoice_no"
            value={formData.book_invoice_no}
            onChange={handleChange}
            placeholder="Book Invoice No"
            className="border p-2 w-full mb-2"
          />

          {/* ITEMS */}

          {items.map((item, i) => (
            <div key={i} className="mb-3">
              <div className="grid grid-cols-4 gap-2">
                {/* PRODUCT */}

                <select
                  value={item.product_id}
                  onChange={(e) =>
                    handleItemChange(i, "product_id", e.target.value)
                  }
                  className="border p-2"
                >
                  <option value="">Product</option>

                  {products.map((p) => (
                    <option key={p.product_id} value={p.product_id}>
                      {p.product_name} | {p.size}
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  value={item.quantity}
                  onChange={(e) =>
                    handleItemChange(i, "quantity", e.target.value)
                  }
                  className="border p-2"
                  placeholder="Qty"
                />

                <input
                  type="number"
                  value={item.unit_price}
                  onChange={(e) =>
                    handleItemChange(i, "unit_price", e.target.value)
                  }
                  className="border p-2"
                  placeholder="Price"
                />

                <button
                  type="button"
                  onClick={() => removeRow(i)}
                  className="text-red-500"
                >
                  <Trash2 size={18} />
                </button>
              </div>

              {errors[`product_${i}`] && (
                <p className="text-red-600 text-sm">{errors[`product_${i}`]}</p>
              )}

              {errors[`quantity_${i}`] && (
                <p className="text-red-600 text-sm">
                  {errors[`quantity_${i}`]}
                </p>
              )}

              {errors[`unit_price_${i}`] && (
                <p className="text-red-600 text-sm">
                  {errors[`unit_price_${i}`]}
                </p>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={addRow}
            className="bg-green-600 text-white px-4 py-2 rounded mb-3"
          >
            + Add Product
          </button>

          <div className="flex justify-end gap-3 mt-4">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="bg-gray-400 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bg-blue-900 text-white px-4 py-2 rounded"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
