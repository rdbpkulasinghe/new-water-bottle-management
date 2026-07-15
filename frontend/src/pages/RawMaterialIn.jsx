import { useEffect, useState } from "react";

import { getMaterials } from "../api/materialApi";
import MainLayout from "../layouts/MainLayout";

import {
  getRawMaterialIns,
  createRawMaterialIn,
  exportRawMaterialInReport,
} from "../api/rawMaterialInApi";

import Pagination from "../components/Pagination";

export default function RawMaterialIn() {
  const [materials, setMaterials] = useState([]);
  const [records, setRecords] = useState([]);

  const [formData, setFormData] = useState({
    material_id: "",
    in_date: "",
    quantity: "",
    unit_price: "",
    invoice_no: "",
  });

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );

  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  const loadMaterials = async () => {
    try {
      const res = await getMaterials();
      setMaterials(res.data);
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

  const totalPages = Math.ceil(records.length / rowsPerPage);

  const currentRecords = records.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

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
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold">Raw Material In</h1>

          <div className="flex gap-3">
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="border p-2 rounded"
            />

            <button
              onClick={() => exportRawMaterialInReport(selectedMonth)}
              className="bg-green-600 text-white px-4 py-2 rounded"
            >
              Export Excel
            </button>
          </div>
        </div>

        {/* ================= FORM ================= */}
        <form
          onSubmit={handleSubmit}
          className="bg-white p-5 rounded-xl shadow mb-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {/* MATERIAL SELECT */}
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
                  {`${m.material_name} | ${m.supplier_name} | ${m.material_type_name} | ${m.size_name}`}
                </option>
              ))}
            </select>

            {/* DATE */}
            <input
              type="date"
              name="in_date"
              value={formData.in_date}
              onChange={handleChange}
              className="border p-3 rounded"
              required
            />

            {/* QUANTITY */}
            <input
              type="number"
              name="quantity"
              placeholder="Quantity"
              value={formData.quantity}
              onChange={handleChange}
              className="border p-3 rounded"
              required
            />

            {/* UNIT PRICE */}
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

            {/* INVOICE */}
            <input
              type="text"
              name="invoice_no"
              placeholder="Invoice No"
              value={formData.invoice_no}
              onChange={handleChange}
              className="border p-3 rounded"
              required
            />
          </div>

          <button
            type="submit"
            className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded"
          >
            Save
          </button>
        </form>

        {/* ================= TABLE ================= */}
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
              {currentRecords.length > 0 ? (
                currentRecords.map((r) => (
                  <tr key={r.raw_in_id} className="border-b">
                    <td className="p-3">{r.material_name}</td>
                    <td className="p-3">{r.in_date?.split("T")[0]}</td>
                    <td className="p-3">{r.quantity}</td>
                    <td className="p-3">{r.unit_price}</td>
                    <td className="p-3">{r.total_price}</td>
                    <td className="p-3">{r.invoice_no}</td>

                    {/* supplier still shown via JOIN */}
                    <td className="p-3">{r.supplier_name}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="p-4 text-center text-gray-500">
                    No records found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>
    </MainLayout>
  );
}
