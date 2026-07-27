import { useEffect, useState } from "react";
import {
  createDistribution,
  updateDistribution,
  getDistributions,
} from "../../api/distributionApi";

import { Trash2 } from "lucide-react";

export default function DistributionForm({
  setIsOpen,
  setRecords,
  customers,
  products,
  editing,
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

  // LOAD EDIT DATA

  useEffect(() => {
    if (editing) {
      setFormData({
        customer_id: editing.customer_id,

        distribution_date: editing.distribution_date?.split("T")[0],

        book_invoice_no: editing.book_invoice_no || "",

        remarks: editing.remarks || "",
      });

      setItems(
        editing.items.map((item) => ({
          product_id: item.product_id,

          quantity: item.quantity,

          unit_price: item.unit_price,
        })),
      );
    }
  }, [editing]);

  // INPUT CHANGE

  const handleChange = (e) => {
    setFormData({
      ...formData,

      [e.target.name]: e.target.value,
    });
  };

  // ITEM CHANGE

  const handleItemChange = (index, field, value) => {
    const data = [...items];

    data[index][field] = value;

    setItems(data);
  };

  // ADD ROW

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

  // REMOVE ROW

  const removeRow = (index) => {
    if (items.length === 1) return;

    const data = [...items];

    data.splice(index, 1);

    setItems(data);
  };

  // VALIDATE

  const validateForm = () => {
    let e = {};

    if (!formData.customer_id) e.customer_id = "Customer required";

    if (!formData.distribution_date) e.distribution_date = "Date required";

    items.forEach((item, i) => {
      if (!item.product_id) e[`product_${i}`] = "Product required";

      if (!item.quantity) e[`quantity_${i}`] = "Quantity required";

      if (!item.unit_price) e[`price_${i}`] = "Price required";
    });

    return e;
  };

  // SUBMIT

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const validation = validateForm();

    if (Object.keys(validation).length > 0) {
      setErrors(validation);

      return;
    }

    try {
      const data = {
        ...formData,

        customer_id: Number(formData.customer_id),

        items: items.map((item) => ({
          product_id: Number(item.product_id),

          quantity: Number(item.quantity),

          unit_price: Number(item.unit_price),
        })),
      };

      // UPDATE

      if (editing) {
        await updateDistribution(
          editing.distribution_id,

          data,
        );
      } else {
        await createDistribution(data);
      }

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
      <div className="bg-white rounded-lg p-6 w-[750px]">
        <h2 className="text-xl font-bold mb-4">
          {editing ? "Edit Distribution" : "Add Distribution"}
        </h2>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 mb-3 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <select
            name="customer_id"
            value={formData.customer_id}
            onChange={handleChange}
            className="border p-2 w-full mb-2"
          >
            <option value="">Select Customer</option>

            {customers.map((c) => (
              <option key={c.customer_id} value={c.customer_id}>
                {c.customer_name}
              </option>
            ))}
          </select>

          <input
            type="date"
            name="distribution_date"
            value={formData.distribution_date}
            onChange={handleChange}
            className="border p-2 w-full mb-2"
          />

          <input
            type="text"
            name="book_invoice_no"
            value={formData.book_invoice_no}
            onChange={handleChange}
            placeholder="Book Invoice No"
            className="border p-2 w-full mb-3"
          />

          {items.map((item, index) => (
            <div key={index} className="grid grid-cols-4 gap-2 mb-3">
              <select
                value={item.product_id}
                onChange={(e) =>
                  handleItemChange(index, "product_id", e.target.value)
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
                placeholder="Qty"
                value={item.quantity}
                onChange={(e) =>
                  handleItemChange(index, "quantity", e.target.value)
                }
                className="border p-2"
              />

              <input
                type="number"
                placeholder="Price"
                value={item.unit_price}
                onChange={(e) =>
                  handleItemChange(index, "unit_price", e.target.value)
                }
                className="border p-2"
              />

              <button
                type="button"
                onClick={() => removeRow(index)}
                className="text-red-600"
              >
                <Trash2 />
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={addRow}
            className="bg-green-600 text-white px-4 py-2 rounded"
          >
            + Add Product
          </button>

          <div className="flex justify-end gap-3 mt-5">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="bg-gray-400 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>

            <button className="bg-blue-700 text-white px-5 py-2 rounded">
              {editing ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
