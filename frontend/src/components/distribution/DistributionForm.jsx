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
    remarks: "",
  });

  const [items, setItems] = useState([
    { product_id: "", quantity: "", unit_price: "" },
  ]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleItemChange = (index, field, value) => {
    const data = [...items];
    data[index][field] = value;
    setItems(data);
  };

  const addRow = () => {
    setItems([...items, { product_id: "", quantity: "", unit_price: "" }]);
  };

  const removeRow = (index) => {
    const data = [...items];
    data.splice(index, 1);
    setItems(data);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await createDistribution({
        ...formData,
        items,
      });

      setIsOpen(false);

      const response = await getDistributions();

      setRecords(response.data);
    } catch (error) {
      console.error("Distribution create error:", error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center">
      <div className="bg-white p-5 w-[700px] rounded">
        <h2 className="text-xl font-bold mb-3">Add Distribution</h2>

        <form onSubmit={handleSubmit}>
          {/* CUSTOMER */}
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

          {/* DATE */}
          <input
            type="date"
            name="distribution_date"
            value={formData.distribution_date}
            onChange={handleChange}
            className="border p-2 w-full mb-3"
          />

          {/* ITEMS */}
          {items.map((item, i) => (
            <div key={i} className="grid grid-cols-4 gap-2 mb-2">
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

              {/* QUANTITY */}
              <input
                type="number"
                value={item.quantity}
                onChange={(e) =>
                  handleItemChange(i, "quantity", e.target.value)
                }
                className="border p-2"
                placeholder="Qty"
              />

              {/* PRICE */}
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
                className="text-red-500 hover:bg-red-100 w-9 h-9 rounded-full flex items-center justify-center transition"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}

          {/* ADD PRODUCT */}
          <button
            type="button"
            onClick={addRow}
            className="bg-green-600 text-white px-4 py-2 rounded mb-3"
          >
            + Add Product
          </button>

          {/* ACTION BUTTONS */}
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
