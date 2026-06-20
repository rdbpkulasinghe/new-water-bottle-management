import { useEffect, useState } from "react";

import { getMaterials } from "../api/materialApi";
import MainLayout from "../layouts/MainLayout";
import { getSuppliers } from "../api/supplierApi";

import {
  getRawMaterialIns,
  createRawMaterialIn,
} from "../api/rawMaterialInApi";

export default function RawMaterialIn() {
  const [materials, setMaterials] = useState([]);
  const [records, setRecords] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [formData, setFormData] = useState({
    material_id: "",
    supplier_id: "",
    in_date: "",
    quantity: "",
    unit_price: "",
    invoice_no: "",
  });

  const loadMaterials = async () => {
    try {
      const res = await getMaterials();
      setMaterials(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  const loadSuppliers = async () => {
    try {
      const res = await getSuppliers();
      setSuppliers(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  const loadRecords = async () => {
    try {
      const res = await getRawMaterialIns();
      setRecords(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    loadMaterials();
    loadSuppliers();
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

      alert("Stock Added Successfully");

      setFormData({
        material_id: "",
        in_date: "",
        quantity: "",
        unit_price: "",
        invoice_no: "",
      });

      loadRecords();
    } catch (error) {
      console.log(error);
      alert("Failed to save record");
    }
  };

  return (
    <MainLayout>
      <div className="p-6">
        <h1 className="text-2xl font-bold mb-6">Raw Material In</h1>

        <form
          onSubmit={handleSubmit}
          className="bg-white p-5 rounded-xl shadow mb-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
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

            <input
              type="text"
              name="invoice_no"
              placeholder="Invoice No"
              value={formData.invoice_no}
              onChange={handleChange}
              className="border p-3 rounded"
              required
            />
            <select
              name="supplier_id"
              value={formData.supplier_id}
              onChange={handleChange}
              className="border p-3 rounded"
              required
            >
              <option value="">Select Supplier</option>

              {suppliers.map((supplier) => (
                <option key={supplier.supplier_id} value={supplier.supplier_id}>
                  {supplier.supplier_name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded"
          >
            Save
          </button>
        </form>

        <div className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-gray-100">
                <th className="p-3 text-left">Material</th>
                <th className="p-3 text-left">Date</th>
                <th className="p-3 text-left">Qty</th>
                <th className="p-3 text-left">Unit Price</th>
                <th className="p-3 text-left">Total</th>
                <th className="p-3 text-left">Invoice No</th>
                <th className="p-3 text-left">Supplier</th>

              </tr>
            </thead>

            <tbody>
              {records.length > 0 ? (
                records.map((r) => (
                  <tr key={r.raw_in_id} className="border-b">
                    <td className="p-3">{r.material_name}</td>

                    <td className="p-3">{r.in_date?.split("T")[0]}</td>

                    <td className="p-3">{r.quantity}</td>

                    <td className="p-3">{r.unit_price}</td>

                    <td className="p-3">{r.total_price}</td>

                    <td className="p-3">{r.invoice_no}</td>
                    
                    <td className="p-3">{r.supplier_name}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="p-4 text-center text-gray-500">
                    No records found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </MainLayout>
  );
}
