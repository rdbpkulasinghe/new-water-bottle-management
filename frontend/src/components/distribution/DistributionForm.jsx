import { useState } from "react";
import {
  createDistribution,
  getDistributions,
} from "../../api/distributionApi";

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
    { product_id: "", quantity: 1, unit_price: 0 },
  ]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleItemChange = (index, field, value) => {
    const data = [...items];
    data[index][field] = value;
    setItems(data);
  };

  const addRow = () => {
    setItems([...items, { product_id: "", quantity: 1, unit_price: 0 }]);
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

        {/* CUSTOMER */}
        <select
          name="customer_id"
          onChange={handleChange}
          className="border p-2 w-full mb-2"
        >
          <option>Select Customer</option>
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
          onChange={handleChange}
          className="border p-2 w-full mb-2"
        />

        {/* ITEMS */}
        {items.map((item, i) => (
          <div key={i} className="grid grid-cols-3 gap-2 mb-2">
            <select
              value={item.product_id}
              onChange={(e) =>
                handleItemChange(i, "product_id", e.target.value)
              }
              className="border p-2"
            >
              <option>Product</option>
              {products.map((p) => (
                <option key={p.product_id} value={p.product_id}>
                  {p.product_name} | {p.size}
                </option>
              ))}
            </select>

            <input
              type="number"
              value={item.quantity}
              onChange={(e) => handleItemChange(i, "quantity", e.target.value)}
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
              className="bg-red-500 text-white p-1"
            >
              X
            </button>
          </div>
        ))}

        <button onClick={addRow} className="bg-green-600 text-white p-2 mb-3">
          + Add Product
        </button>

        {/* SAVE */}
        <button
          onClick={handleSubmit}
          className="bg-blue-900 text-white p-2 w-full"
        >
          Save
        </button>
      </div>
    </div>
  );
}
