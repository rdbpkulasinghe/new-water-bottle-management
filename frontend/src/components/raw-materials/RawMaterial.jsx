import { useEffect, useState } from "react";

import { getMaterials, deleteMaterial } from "../../api/materialApi";

import { getSuppliers } from "../../api/supplierApi";

import MaterialTable from "./MaterialTable";
import MaterialForm from "./MaterialForm";

import Pagination from "../Pagination";

export default function RawMaterial() {
  const [materials, setMaterials] = useState([]);

  const [suppliers, setSuppliers] = useState([]);

  const [isOpen, setIsOpen] = useState(false);

  const [editingMaterial, setEditingMaterial] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  const loadMaterials = async () => {
    try {
      const res = await getMaterials();

      setMaterials(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const loadSuppliers = async () => {
    try {
      const res = await getSuppliers();

      setSuppliers(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    loadMaterials();

    loadSuppliers();
  }, []);

  const handleDelete = async (id) => {
    try {
      await deleteMaterial(id);

      loadMaterials();
    } catch (err) {
      console.log(err);
    }
  };

  const totalPages = Math.ceil(materials.length / rowsPerPage);

  const currentMaterials = materials.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  return (
    <div className="p-6">
      <div className="flex justify-between mb-4">
        <h2 className="text-2xl font-bold">Raw Materials</h2>

        <button
          onClick={() => {
            setEditingMaterial(null);

            setIsOpen(true);
          }}
          className="
          bg-blue-900
          text-white
          px-4 py-2
          rounded-xl
          "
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
  );
}
