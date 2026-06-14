import { useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";

import ProductionForm from "../components/productiondetails/ProductionForm";
import ProductionTable from "../components/productiondetails/ProductionTable";

import { getProductionIn, deleteProductionIn } from "../api/productionApi";

export default function ProductionIn() {
  const [productions, setProductions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  const loadData = async () => {
    try {
      const res = await getProductionIn();
      setProductions(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete production?")) return;

    try {
      await deleteProductionIn(id);
      loadData();
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <MainLayout>
      <div className="flex justify-between mb-5">
        <h1 className="text-3xl font-bold">Production In</h1>

        <button
          onClick={() => setIsOpen(true)}
          className="bg-blue-900 text-white px-4 py-2 rounded"
        >
          Add Production
        </button>
      </div>

      <ProductionTable productions={productions} handleDelete={handleDelete} />

      {isOpen && <ProductionForm setIsOpen={setIsOpen} refresh={loadData} />}
    </MainLayout>
  );
}
