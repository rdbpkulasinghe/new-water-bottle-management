import { useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";
import MaterialForm from "../components/raw-materials/MaterialForm";
import MaterialTable from "../components/raw-materials/MaterialTable";

import { fetchMaterials, deleteMaterial } from "../api/materialApi";

export default function RawMaterials() {
  const [materials, setMaterials] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [editingMaterial, setEditingMaterial] = useState(null);

  // ======================
  // LOAD DATA FROM BACKEND
  // ======================
  useEffect(() => {
    loadMaterials();
  }, []);

  const loadMaterials = async () => {
    try {
      const res = await fetchMaterials();
      setMaterials(res.data);
    } catch (error) {
      console.log("Error loading materials:", error);
    }
  };

  // ======================
  // DELETE MATERIAL
  // ======================
  const handleDelete = async (id) => {
    try {
      await deleteMaterial(id);
      loadMaterials(); // refresh list
    } catch (error) {
      console.log("Delete error:", error);
    }
  };

  // ======================
  // EDIT MATERIAL
  // ======================
  const handleEdit = (material) => {
    setEditingMaterial(material);
    setIsOpen(true);
  };

  // ======================
  // FILTER SEARCH
  // ======================
  const filteredMaterials = materials.filter((material) =>
    material.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <MainLayout>
      {/* HEADER */}
      <div className="flex justify-between items-center mb-6">
        <input
          type="text"
          placeholder="Search materials..."
          className="border p-3 rounded-xl w-full md:w-80"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <button
          onClick={() => {
            setEditingMaterial(null);
            setIsOpen(true);
          }}
          className="bg-blue-900 text-white px-5 py-3 rounded-xl ml-4"
        >
          Add Material
        </button>
      </div>

      {/* TABLE COMPONENT */}
      <MaterialTable
        materials={filteredMaterials}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* FORM MODAL */}
      {isOpen && (
        <MaterialForm
          setIsOpen={setIsOpen}
          materials={materials}
          setMaterials={setMaterials}
          editingMaterial={editingMaterial}
          setEditingMaterial={setEditingMaterial}
          refresh={loadMaterials}
        />
      )}
    </MainLayout>
  );
}
