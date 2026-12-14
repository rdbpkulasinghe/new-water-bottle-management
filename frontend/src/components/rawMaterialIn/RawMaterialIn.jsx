import { useEffect, useState } from "react";

import { getMaterials } from "../../api/materialApi";

import RawInForm from "../../components/rawMaterialIn/RawInForm";

import {
  getRawMaterialIns,
  createRawMaterialIn,
  exportRawMaterialInReport,
} from "../../api/rawMaterialInApi";

import Pagination from "../Pagination";

export default function RawMaterialIn() {
  const [materials, setMaterials] = useState([]);
  const [records, setRecords] = useState([]);

  const [error, setError] = useState("");

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );

  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  useEffect(() => {
    loadMaterials();
    loadRecords();
  }, []);

  const loadMaterials = async () => {
    try {
      const res = await getMaterials();
      setMaterials(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const loadRecords = async () => {
    try {
      const res = await getRawMaterialIns();
      setRecords(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  // SAVE MULTIPLE MATERIALS
  const handleSave = async (payload) => {
    setError("");

    try {
      await createRawMaterialIn(payload);

      alert("Stock Added Successfully");

      await loadRecords();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save record");

      throw err;
    }
  };

  const totalPages = Math.ceil(records.length / rowsPerPage);

  const currentRecords = records.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  return (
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

      {error && (
        <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>
      )}

      {/* SEPARATE FORM COMPONENT */}
      <RawInForm materials={materials} onSubmit={handleSave} />

      {/* RECORDS TABLE */}
      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-gray-100">
              <th className="p-3 text-left">Material</th>
              <th className="p-3 text-left">Date</th>
              <th className="p-3 text-left">Qty</th>
              <th className="p-3 text-left">Unit Price</th>
              <th className="p-3 text-left">Total</th>
              <th className="p-3 text-left">Invoice</th>
              <th className="p-3 text-left">Supplier</th>
            </tr>
          </thead>

          <tbody>
            {currentRecords.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-5 text-center text-gray-500">
                  No records found
                </td>
              </tr>
            ) : (
              currentRecords.map((r) => (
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
  );
}
