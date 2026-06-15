import { useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";

import ProductionForm from "../components/productiondetails/ProductionForm";
import ProductionTable from "../components/productiondetails/ProductionTable";

import {
  getProductionIn,
  deleteProductionIn,
  startProduction,
  completeProduction,
  cancelProduction,
} from "../api/productionApi";

export default function ProductionIn() {
  const [productions, setProductions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  const loadData = async () => {
    const res = await getProductionIn();
    setProductions(res.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id) => {
    await deleteProductionIn(id);
    loadData();
  };

  const handleStatusChange = async (id, status) => {
    const allowed = ["IN_PROGRESS", "COMPLETED", "CANCELLED"];

    if (!allowed.includes(status)) return;

    switch (status) {
      case "IN_PROGRESS":
        await startProduction(id);
        break;
      case "COMPLETED":
        await completeProduction(id);
        break;
      case "CANCELLED":
        await cancelProduction(id);
        break;
    }

    loadData();
  };

  return (
    <MainLayout>
      <div className="flex justify-between mb-5">
        <h1 className="text-3xl font-bold">Production In</h1>

        <button
          onClick={() => setIsOpen(true)}
          className="bg-blue-900 text-white px-4 py-2 rounded"
        >
          + Add Production
        </button>
      </div>

      <ProductionTable
        productions={productions}
        handleDelete={handleDelete}
        handleStatusChange={handleStatusChange}
      />

      {isOpen && <ProductionForm setIsOpen={setIsOpen} refresh={loadData} />}
    </MainLayout>
  );
}
