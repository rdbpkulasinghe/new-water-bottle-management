import { useEffect, useState } from "react";

import DistributionForm from "./DistributionForm";
import DistributionTable from "./DistributionTable";
import LorryLoadingForm from "../lorry/LorryLoadingForm";

import {
  getDistributions,
  deleteDistribution,
  exportDistributionReport,
} from "../../api/distributionApi";

import { getCustomers } from "../../api/customerApi";
import { getProducts } from "../../api/productApi";
import Pagination from "../../components/Pagination";

export default function Distribution() {
  const [records, setRecords] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );

  // =========================
  // SEARCH
  // =========================
  const [search, setSearch] = useState("");

  // =========================
  // PAGINATION
  // =========================
  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  // =========================
  // FILTER BY INVOICE / BOOK INVOICE
  // =========================
  const filteredRecords = records.filter((record) => {
    const searchValue = search.trim().toLowerCase();

    if (!searchValue) return true;

    const invoiceNumber = String(record.invoice_number || "").toLowerCase();
    const bookInvoiceNo = String(record.book_invoice_no || "").toLowerCase();

    return (
      invoiceNumber.includes(searchValue) || bookInvoiceNo.includes(searchValue)
    );
  });

  const totalPages = Math.ceil(filteredRecords.length / rowsPerPage);

  const currentRecords = filteredRecords.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [isLorryLoadingOpen, setIsLorryLoadingOpen] = useState(false);

  // =========================
  // LOAD ALL
  // =========================
  const loadAll = async () => {
    try {
      const [d, c, p] = await Promise.all([
        getDistributions(),
        getCustomers(),
        getProducts(),
      ]);

      setRecords(d.data || []);
      setCustomers(c.data || []);
      setProducts(p.data || []);

      setCurrentPage(1);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  // =========================
  // RESET PAGE WHEN SEARCH CHANGES
  // =========================
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  // =========================
  // DELETE
  // =========================
  const handleDelete = async (id) => {
    try {
      await deleteDistribution(id);

      loadAll();
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <div>
      {/* HEADER */}
      <div className="flex justify-between items-center mb-5">
        <h1 className="text-xl font-bold">Distribution</h1>

        <div className="flex gap-3">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="border p-2 rounded"
          />

          <button
            onClick={() => exportDistributionReport(selectedMonth)}
            className="bg-green-600 text-white px-4 py-2 rounded"
          >
            Export Excel
          </button>
          <button
            onClick={() => setIsLorryLoadingOpen(true)}
            className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded"
          >
            <span className="mr-2">🚚</span>
            Load to Lorry
          </button>

          <button
            onClick={() => {
              setEditing(null);
              setIsOpen(true);
            }}
            className="bg-blue-900 text-white px-4 py-2 rounded"
          >
            + Add Distribution
          </button>
        </div>
      </div>

      {/* SEARCH BAR */}
      <div className="mb-5">
        <div className="relative max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Invoice No or Book Invoice No..."
            className="w-full border border-gray-300 rounded-lg px-4 py-2.5 pr-10 outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />

          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
            >
              ✕
            </button>
          )}
        </div>

        {search && (
          <p className="text-sm text-gray-500 mt-2">
            {filteredRecords.length} distribution
            {filteredRecords.length !== 1 ? "s" : ""} found
          </p>
        )}
      </div>

      {/* DISTRIBUTION TABLE */}
      <DistributionTable
        records={currentRecords}
        handleDelete={handleDelete}
        setEditing={setEditing}
        setIsOpen={setIsOpen}
      />

      {/* NO RESULTS */}
      {search && filteredRecords.length === 0 && (
        <div className="bg-white border rounded-lg p-8 text-center text-gray-500">
          No distributions found for{" "}
          <span className="font-medium">"{search}"</span>
        </div>
      )}

      {/* PAGINATION */}
      {totalPages > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      )}

      {/* FORM */}
      {isOpen && (
        <DistributionForm
          setIsOpen={setIsOpen}
          setRecords={setRecords}
          customers={customers}
          products={products}
          editing={editing}
          setEditing={setEditing}
          reload={loadAll}
        />
      )}

      {/* LORRY LOADING FORM */}
      {isLorryLoadingOpen && (
        <LorryLoadingForm onClose={() => setIsLorryLoadingOpen(false)} />
      )}
    </div>
  );
}
