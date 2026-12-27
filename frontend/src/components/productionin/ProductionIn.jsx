import { useEffect, useState } from "react";

import ProductionForm from "../productionin/ProductionForm";
import ProductionTable from "../productionin/ProductionTable";

import {
  getProductionIn,
  deleteProductionIn,
  updateProductionStatus,
  getProductionInById,
  exportProductionReport,
} from "../../api/productionApi";

import Pagination from "../Pagination";

export default function ProductionIn() {
  const [productions, setProductions] = useState([]);

  const [isOpen, setIsOpen] = useState(false);

  const [selectedProduction, setSelectedProduction] = useState(null);

  const [isViewOpen, setIsViewOpen] = useState(false);

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );
  // ADD THIS
  const [searchTerm, setSearchTerm] = useState("");

  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  const loadData = async () => {
    const res = await getProductionIn();

    setProductions(res.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id) => {
    try {
      await deleteProductionIn(id);

      const response = await getProductionIn();

      setProductions(response.data);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete production");
    }
  };

  const handleStatusChange = async (id, status) => {
    await updateProductionStatus(id, status);

    loadData();
  };

  const handleView = async (production) => {
    const res = await getProductionInById(production.prod_in_id);

    setSelectedProduction({
      ...res.data.header,

      items: res.data.details,
    });

    setIsViewOpen(true);
  };

  // FILTER PRODUCTIONS
  const filteredProductions = productions.filter((p) => {
    const search = searchTerm.toLowerCase().trim();

    if (!search) return true;

    return (
      String(p.prod_in_id || "")
        .toLowerCase()
        .includes(search) ||
      String(p.in_date || "")
        .toLowerCase()
        .includes(search) ||
      String(p.size || "")
        .toLowerCase()
        .includes(search) ||
      String(p.shift_name || "")
        .toLowerCase()
        .includes(search) ||
      String(p.operator_name || "")
        .toLowerCase()
        .includes(search)
    );
  });

  // RESET PAGE WHEN SEARCH CHANGES
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // PAGINATION
  const totalPages = Math.ceil(filteredProductions.length / rowsPerPage);

  const currentProductions = filteredProductions.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  return (
    <div className="pt-6">
      {/* HEADER */}

      <div className="flex justify-between mb-5">
        <h1 className="text-3xl font-bold">Production In</h1>

        <div className="flex gap-3">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="border px-3 py-2 rounded"
          />

          <button
            onClick={() => exportProductionReport(selectedMonth)}
            className="
            bg-green-600
            text-white
            px-4 py-2
            rounded
            "
          >
            Export Excel
          </button>

          <button
            onClick={() => setIsOpen(true)}
            className="
            bg-blue-900
            text-white
            px-4 py-2
            rounded
            "
          >
            + Add Production
          </button>
        </div>
      </div>

      {/* SEARCH */}
      <div className="mb-5">
        <input
          type="text"
          placeholder="Search ID, date, size, shift or operator..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full max-w-md rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
        />
      </div>

      <ProductionTable
        productions={currentProductions}
        handleDelete={handleDelete}
        handleStatusChange={handleStatusChange}
        handleView={handleView}
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {isOpen && <ProductionForm setIsOpen={setIsOpen} refresh={loadData} />}

      {/* VIEW MODAL */}

      {isViewOpen && selectedProduction && (
        <div
          className="
          fixed inset-0
          bg-black/50
          flex items-center
          justify-center
        "
        >
          <div
            className="
            bg-white
            p-6
            rounded-xl
            w-full
            max-w-xl
          "
          >
            <h2 className="text-xl font-bold mb-4">
              Production {selectedProduction.prod_in_id}
            </h2>

            <p className="mb-3">
              Date: {selectedProduction.in_date?.split("T")[0]}
            </p>

            <div
              className="
              border
              p-3
              rounded
              mb-4
            "
            >
              <h3 className="font-semibold">Target</h3>

              <p>
                Product: {selectedProduction.product_name} (
                {selectedProduction.size})
              </p>
              <p>Production Type: {selectedProduction.production_type}</p>

              <p>
                Filling ID:{" "}
                {selectedProduction.production_type === "FILLING"
                  ? selectedProduction.filling_id
                  : "-"}
              </p>

              <p>Quantity: {selectedProduction.target_quantity || 0}</p>
            </div>

            <div
              className="
              border
              p-3
              rounded
            "
            >
              <h3 className="font-semibold mb-2">Items</h3>

              {selectedProduction.items?.length > 0 ? (
                selectedProduction.items.map((item, i) => (
                  <div key={i} className="flex justify-between">
                    <span>{item.material_name}</span>

                    <span>{item.quantity}</span>
                  </div>
                ))
              ) : (
                <p className="text-gray-400">No items</p>
              )}
            </div>

            <div className="text-right mt-4">
              <button
                onClick={() => setIsViewOpen(false)}
                className="
                bg-gray-500
                text-white
                px-4 py-2
                rounded
                "
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
