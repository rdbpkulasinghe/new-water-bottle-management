import { useEffect, useState } from "react";

import { getFillings, deleteFilling } from "../../api/fillingApi";

import FillingTable from "./FillingTable";
import FillingForm from "./FillingForm";

export default function Filling() {
  const [fillings, setFillings] = useState([]);

  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  // =========================
  // LOAD FILLINGS
  // =========================
  const loadFillings = async () => {
    try {
      setLoading(true);

      const response = await getFillings();

      console.log("GET FILLINGS RESPONSE:", response);

      // If API returns axios response
      const data = response?.data ?? response ?? [];

      setFillings(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Failed to load fillings:", error);

      setFillings([]);

      alert(error?.response?.data?.message || "Failed to load filling records");
    } finally {
      setLoading(false);
    }
  };

  // =========================
  // INITIAL LOAD
  // =========================
  useEffect(() => {
    loadFillings();
  }, []);

  // =========================
  // OPEN CREATE FORM
  // =========================
  const openCreate = () => {
    setEditing(null);
    setIsOpen(true);
  };

  // =========================
  // OPEN EDIT FORM
  // =========================
  const handleEdit = (filling) => {
    setEditing(filling);
    setIsOpen(true);
  };

  // =========================
  // CLOSE FORM
  // =========================
  const closeForm = () => {
    setIsOpen(false);
    setEditing(null);
  };

  // =========================
  // DELETE FILLING
  // =========================
  const handleDelete = async (filling) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete filling record #${filling.filling_id}?`,
    );

    if (!confirmed) return;

    try {
      await deleteFilling(filling.filling_id);

      // Refresh table after delete
      await loadFillings();
    } catch (error) {
      console.error("Delete filling error:", error);

      alert(
        error?.response?.data?.message || "Failed to delete filling record",
      );
    }
  };

  // =========================
  // VIEW FILLING
  // =========================
  const handleView = (filling) => {
    alert(
      `Filling ID: ${filling.filling_id}\n` +
        `Customer: ${filling.customer_name || "-"}\n` +
        `Product: ${filling.size || "-"}\n` +
        `Quantity: ${filling.quantity || 0}\n` +
        `Filling Date: ${
          filling.filling_date
            ? new Date(filling.filling_date).toLocaleDateString()
            : "-"
        }\n` +
        `Status: ${filling.status || "-"}\n` +
        `Remarks: ${filling.remarks || "-"}`,
    );
  };

  // =========================
  // SEARCH
  // =========================
  const searchText = search.trim().toLowerCase();

  const filteredFillings = fillings.filter((filling) => {
    return (
      String(filling.filling_id || "")
        .toLowerCase()
        .includes(searchText) ||
      String(filling.customer_name || "")
        .toLowerCase()
        .includes(searchText) ||
      String(filling.size || "")
        .toLowerCase()
        .includes(searchText)
    );
  });

  return (
    <div className="p-6">
      {/* =========================
          HEADER
      ========================= */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Filling</h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage customer empty bottle filling requests
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Add Filling
        </button>
      </div>

      {/* =========================
          SEARCH
      ========================= */}
      <div className="mb-5">
        <input
          type="text"
          placeholder="Search customer, product or filling ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-md rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
        />
      </div>

      {/* =========================
          TABLE
      ========================= */}
      <FillingTable
        fillings={filteredFillings}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onView={handleView}
        loading={loading}
      />

      {/* =========================
          FORM
      ========================= */}
      {isOpen && (
        <FillingForm
          setIsOpen={closeForm}
          loadFillings={loadFillings}
          editing={editing}
        />
      )}
    </div>
  );
}
