import { useEffect, useState } from "react";

import ProductionOutForm from "./ProductionOutForm";
import ProductionOutTable from "./ProductionOutTable";
import DamageForm from "../damage/DamageForm";
import {
  getProductionOut,
  deleteProductionOut,
  exportProductionOutReport,
} from "../../api/productionOutApi";

import { getProductionIn } from "../../api/productionApi";
import { getCustomers } from "../../api/customerApi";
import { getProductionMaterials } from "../../api/rawMaterialStockApi";

import Pagination from "../Pagination";

export default function ProductionOut() {
  const [records, setRecords] = useState([]);
  const [productions, setProductions] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [materials, setMaterials] = useState([]);

  const [isOpen, setIsOpen] = useState(false);
  const [isDamageOpen, setIsDamageOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );

  const [searchTerm, setSearchTerm] = useState("");

  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  useEffect(() => {
    loadProductionOut();
    loadProductionIn();
    loadCustomers();
    loadMaterials();
  }, []);

  const loadProductionIn = async () => {
    try {
      const res = await getProductionIn();
      setProductions(res.data);
    } catch (err) {
      console.log(err);
    }
  };
  const loadCustomers = async () => {
    try {
      const res = await getCustomers();
      setCustomers(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const loadMaterials = async () => {
    try {
      const res = await getProductionMaterials();
      console.log("PRODUCTION MATERIALS:", res.data);
      setMaterials(res.data);
    } catch (err) {
      console.log("MATERIAL ERROR:", err);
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

  // SEARCH FILTER
  const filteredRecords = records.filter((r) => {
    const search = searchTerm.toLowerCase().trim();

    if (!search) return true;

    const dateTime = new Date(r.created_at).toLocaleString("en-GB", {
      timeZone: "Asia/Colombo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });

    return (
      dateTime.toLowerCase().includes(search) ||
      String(r.prod_in_id || "")
        .toLowerCase()
        .includes(search)
    );
  });

  // RESET PAGE WHEN SEARCH CHANGES
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // PAGINATION
  const totalPages = Math.ceil(filteredRecords.length / rowsPerPage);

  const currentRecords = filteredRecords.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  return (
    <div className="pt-6">
      <div className="flex justify-between mb-5">
        <h1 className="text-3xl font-bold">Production Out</h1>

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
            onClick={() => setIsDamageOpen(true)}
            className="bg-red-600 text-white px-4 py-2 rounded"
          >
            + Add Damage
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

      {/* SEARCH */}
      <div className="mb-5">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search Date & Time or IN ID..."
          className="w-full max-w-md rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
        />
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
      {isDamageOpen && (
        <DamageForm
          setIsDamageOpen={setIsDamageOpen}
          productions={productions}
          customers={customers}
          materials={materials}
        />
      )}
    </div>
  );
}
