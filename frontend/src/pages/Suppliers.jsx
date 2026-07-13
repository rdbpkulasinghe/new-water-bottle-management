import { useEffect, useState } from "react";
import { getSuppliers, deleteSupplier } from "../api/supplierApi";

import SupplierTable from "../components/Suppliers/SupplierTable";
import SupplierForm from "../components/Suppliers/SupplierForm";
import MainLayout from "../layouts/MainLayout";
import Pagination from "../components/Pagination";

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  const loadSuppliers = async () => {
    try {
      const res = await getSuppliers();
      setSuppliers(res.data);
    } catch (error) {
      console.error("Error loading suppliers:", error);
    }
  };

  const totalPages = Math.ceil(suppliers.length / rowsPerPage);

  const currentSuppliers = suppliers.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  useEffect(() => {
    loadSuppliers();
  }, []);

  const handleDelete = async (id) => {
    try {
      await deleteSupplier(id);
      loadSuppliers();
    } catch (error) {
      console.error("Error deleting supplier:", error);
    }
  };

  return (
    <MainLayout>
      <div className="p-6">
        <div className="flex justify-between mb-4">
          <h2 className="text-2xl font-bold">Suppliers</h2>

          <button
            onClick={() => {
              setEditingSupplier(null);
              setIsOpen(true);
            }}
            className="bg-blue-900 text-white px-4 py-2 rounded-xl"
          >
            Add Supplier
          </button>
        </div>

        <SupplierTable
          suppliers={currentSuppliers}
          onEdit={(supplier) => {
            setEditingSupplier(supplier);
            setIsOpen(true);
          }}
          onDelete={handleDelete}
        />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />

        {isOpen && (
          <SupplierForm
            setIsOpen={setIsOpen}
            editingSupplier={editingSupplier}
            setEditingSupplier={setEditingSupplier}
            refresh={loadSuppliers}
          />
        )}
      </div>
    </MainLayout>
  );
}
