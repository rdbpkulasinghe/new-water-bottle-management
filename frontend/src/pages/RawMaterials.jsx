import { useEffect, useState } from "react";
import { getMaterials, deleteMaterial } from "../api/materialApi";

import MaterialTable from "../components/raw-materials/MaterialTable";
import MaterialForm from "../components/raw-materials/MaterialForm";
import MainLayout from "../layouts/MainLayout";

import { getSuppliers } from "../api/supplierApi";
import Pagination from "../components/Pagination";

export default function RawMaterial() {
  const [materials, setMaterials] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  const loadMaterials = async () => {
    const res = await getMaterials();
    setMaterials(res.data);
  };

  const totalPages = Math.ceil(materials.length / rowsPerPage);

  const currentMaterials = materials.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  const loadSuppliers = async () => {
    const res = await getSuppliers();
    setSuppliers(res.data);
  };

  useEffect(() => {
    loadMaterials();
    loadSuppliers();
  }, []);

  const handleDelete = async (id) => {
    await deleteMaterial(id);
    loadMaterials();
  };

  return (
    <MainLayout>
      <div className="p-6">
        <div className="flex justify-between mb-4">
          <h2 className="text-2xl font-bold">Raw Materials</h2>

          <button
            onClick={() => setIsOpen(true)}
            className="bg-blue-900 text-white px-4 py-2 rounded-xl"
          >
            Add Material
          </button>
        </div>

        <MaterialTable
          materials={currentMaterials}
          onEdit={(m) => {
            setEditingMaterial(m);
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
          <MaterialForm
            setIsOpen={setIsOpen}
            editingMaterial={editingMaterial}
            setEditingMaterial={setEditingMaterial}
            refresh={loadMaterials}
            suppliers={suppliers}
          />
        )}
      </div>
    </MainLayout>
  );
}
