import { useState } from "react";
import MainLayout from "../layouts/MainLayout";
import MaterialForm from "../components/raw-materials/MaterialForm";

export default function RawMaterials() {
  const [materials, setMaterials] = useState([
    {
      id: 1,
      name: "Bottle",
      category: "Plastic",
      quantity: 1000,
      supplier: "ABC Suppliers",
      price: 20,
    },
  ]);
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [editingMaterial, setEditingMaterial] = useState(null);
  const filteredMaterials = materials.filter((material) =>
    material.name.toLowerCase().includes(search.toLowerCase()),
  );
  const handleDelete = (id) => {
    const filteredMaterials = materials.filter(
      (material) => material.id !== id,
    );

    setMaterials(filteredMaterials);
  };

  const handleEdit = (material) => {
    setEditingMaterial(material);
    setIsOpen(true);
  };

  return (
    <MainLayout>
      <div className="flex justify-between items-center mb-6">
        <div className="mb-5">
          <input
            type="text"
            placeholder="Search materials..."
            className="w-full md:w-80 border p-3 rounded-xl"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <h1 className="text-3xl font-bold">Raw Materials</h1>

        <button
          onClick={() => setIsOpen(true)}
          className="bg-blue-900 text-white px-5 py-3 rounded-xl"
        >
          Add Material
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-5">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left p-3">Name</th>
              <th className="text-left p-3">Category</th>
              <th className="text-left p-3">Quantity</th>
              <th className="text-left p-3">Supplier</th>
              <th className="text-left p-3">Price</th>
              <th className="text-left p-3">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredMaterials.map((material) => (
              <tr key={material.id} className="border-b">
                <td className="p-3">{material.name}</td>

                <td className="p-3">{material.category}</td>

                <td className="p-3">{material.quantity}</td>

                <td className="p-3">{material.supplier}</td>

                <td className="p-3">Rs. {material.price}</td>

                <td className="p-3 flex gap-2">
                  <button
                    onClick={() => handleEdit(material)}
                    className="bg-yellow-400 px-3 py-1 rounded-lg"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(material.id)}
                    className="bg-red-500 text-white px-3 py-1 rounded-lg"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {isOpen && (
          <MaterialForm
            setIsOpen={setIsOpen}
            materials={materials}
            setMaterials={setMaterials}
            editingMaterial={editingMaterial}
            setEditingMaterial={setEditingMaterial}
          />
        )}
      </div>
    </MainLayout>
  );
}
