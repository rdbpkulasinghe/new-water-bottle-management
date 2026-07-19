import { useEffect, useState } from "react";

import ProductionOutForm from "../productiondetails/ProductionOutForm";
import ProductionOutTable from "../productiondetails/ProductionOutTable";

import {
  getProductionOut,
  deleteProductionOut,
  exportProductionOutReport,
} from "../../api/productionOutApi";

import { getProductionIn } from "../../api/productionApi";

import Pagination from "../Pagination";

export default function ProductionOut() {
  const [records, setRecords] = useState([]);
  const [productions, setProductions] = useState([]);

  const [isOpen, setIsOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );

  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  useEffect(() => {
    loadProductionOut();
    loadProductionIn();
  }, []);

  const loadProductionIn = async () => {
    try {
      const res = await getProductionIn();
      setProductions(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const loadProductionOut = async () => {
    try {
      const res = await getProductionOut();
      setRecords(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteProductionOut(id);

      setRecords((prev) => prev.filter((r) => r.prod_out_id !== id));
    } catch (err) {
      console.log(err);
    }
  };

  const totalPages = Math.ceil(records.length / rowsPerPage);

  const currentRecords = records.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  return (
    <div>
      <div className="flex justify-between mb-5">
        <h1 className="text-xl font-bold">Production Out</h1>

        <div className="flex gap-3">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="border px-3 py-2 rounded"
          />

          <button
            onClick={() => exportProductionOutReport(selectedMonth)}
            className="bg-green-600 text-white px-4 py-2 rounded"
          >
            Export Excel
          </button>

          <button
            onClick={() => {
              setEditingRecord(null);
              setIsOpen(true);
            }}
            className="bg-blue-900 text-white px-4 py-2 rounded"
          >
            + Add Production Out
          </button>
        </div>
      </div>

      <ProductionOutTable
        records={currentRecords}
        handleDelete={handleDelete}
        setEditingRecord={setEditingRecord}
        setIsOpen={setIsOpen}
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {isOpen && (
        <ProductionOutForm
          setIsOpen={setIsOpen}
          setRecords={setRecords}
          productions={productions}
          productionOutRecords={records}
          editingRecord={editingRecord}
          setEditingRecord={setEditingRecord}
        />
      )}
    </div>
  );
}
