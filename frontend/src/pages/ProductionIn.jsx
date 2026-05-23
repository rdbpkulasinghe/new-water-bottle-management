import { useState } from "react";
import MainLayout from "../layouts/MainLayout";
import ProductionForm from "../components/productiondetails/production_inForm";
import ProductionTable from "../components/productiondetails/production_inTable";

export default function ProductionIn() {
  const [materials, setMaterials] = useState([
    {
      id: 1,
      date: "2025-07-25",
      materialType: "Bottle",
      bottleSize: "5L",
      labelType: "Customer Label - 5L",
      lidType: "Blue Lid",
      handleType: "5L Handle",
      inOut: "IN",
      quantity: 1000,
      price: 20,
    },
  ]);

  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [editingMaterial, setEditingMaterial] = useState(null);

  const filteredMaterials = materials.filter(
    (material) =>
      material.materialType.toLowerCase().includes(search.toLowerCase()) ||
      material.bottleSize.toLowerCase().includes(search.toLowerCase()) ||
      material.labelType.toLowerCase().includes(search.toLowerCase()) ||
      material.lidType.toLowerCase().includes(search.toLowerCase()) ||
      material.handleType.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = (id) => {
    const updatedMaterials = materials.filter(
      (material) => material.id !== id
    );
    setMaterials(updatedMaterials);
  };

  const handleEdit = (material) => {
    setEditingMaterial(material);
    setIsOpen(true);
  };

  return (
    <MainLayout>
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-6">
        <input
          type="text"
          placeholder="Search production..."
          className="w-full md:w-80 border p-3 rounded-xl"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <h1 className="text-3xl font-bold">Production Details</h1>

        <button
          onClick={() => {
            setEditingMaterial(null);
            setIsOpen(true);
          }}
          className="bg-blue-900 text-white px-5 py-3 rounded-xl"
        >
          Add Production
        </button>
      </div>

      {/* TABLE COMPONENT */}
      <ProductionTable
        filteredMaterials={filteredMaterials}
        handleEdit={handleEdit}
        handleDelete={handleDelete}
      />

      {/* FORM MODAL */}
      {isOpen && (
        <ProductionForm
          setIsOpen={setIsOpen}
          materials={materials}
          setMaterials={setMaterials}
          editingMaterial={editingMaterial}
          setEditingMaterial={setEditingMaterial}
        />
      )}
    </MainLayout>
  );
}