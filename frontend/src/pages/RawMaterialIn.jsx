import { useEffect, useState } from "react";

import { getMaterials } from "../api/materialApi";

import {
  getRawMaterialIns,
  createRawMaterialIn,
} from "../api/rawMaterialInApi";

export default function RawMaterialIn() {
  const [materials, setMaterials] = useState([]);
  const [records, setRecords] = useState([]);

  const [formData, setFormData] = useState({
    material_id: "",
    in_date: "",
    quantity: "",
    unit_price: "",
  });

  const loadMaterials = async () => {
    const res = await getMaterials();
    setMaterials(res.data);
  };

  const loadRecords = async () => {
    const res = await getRawMaterialIns();
    setRecords(res.data);
  };

  useEffect(() => {
    loadMaterials();
    loadRecords();
  }, []);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await createRawMaterialIn(formData);

      alert("Stock Added");

      setFormData({
        material_id: "",
        in_date: "",
        quantity: "",
        unit_price: "",
      });

      loadRecords();
    } catch (error) {
      console.log(error);
      alert("Failed");
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Raw Material In</h1>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-5 rounded-xl shadow mb-6"
      >
        <div className="grid grid-cols-4 gap-4">
          <select
            name="material_id"
            value={formData.material_id}
            onChange={handleChange}
            className="border p-3 rounded"
            required
          >
            <option value="">Select Material</option>

            {materials.map((m) => (
              <option key={m.material_id} value={m.material_id}>
                {m.material_name}
              </option>
            ))}
          </select>

          <input
            type="date"
            name="in_date"
            value={formData.in_date}
            onChange={handleChange}
            className="border p-3 rounded"
            required
          />

          <input
            type="number"
            name="quantity"
            placeholder="Quantity"
            value={formData.quantity}
            onChange={handleChange}
            className="border p-3 rounded"
            required
          />

          <input
            type="number"
            step="0.01"
            name="unit_price"
            placeholder="Unit Price"
            value={formData.unit_price}
            onChange={handleChange}
            className="border p-3 rounded"
            required
          />
        </div>

        <button className="mt-4 bg-blue-600 text-white px-6 py-2 rounded">
          Save
        </button>
      </form>

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="p-3">Material</th>
              <th className="p-3">Date</th>
              <th className="p-3">Qty</th>
              <th className="p-3">Unit Price</th>
              <th className="p-3">Total</th>
            </tr>
          </thead>

          <tbody>
            {records.map((r) => (
              <tr key={r.raw_in_id} className="border-b">
                <td className="p-3">{r.material_name}</td>

                <td className="p-3">{r.in_date?.split("T")[0]}</td>

                <td className="p-3">{r.quantity}</td>

                <td className="p-3">{r.unit_price}</td>

                <td className="p-3">{r.total_price}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
