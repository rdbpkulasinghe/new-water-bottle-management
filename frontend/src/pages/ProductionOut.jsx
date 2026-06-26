import { useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";
import ProductionOutForm from "../components/productiondetails/ProductionOutForm";
import ProductionOutTable from "../components/productiondetails/ProductionOutTable";

const API = "http://localhost:5001/api";

export default function ProductionOut() {
  const [records, setRecords] = useState([]);
  const [productions, setProductions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  useEffect(() => {
    fetch(`${API}/production-out`)
      .then((r) => r.json())
      .then(setRecords);

    fetch(`${API}/production-in`)
      .then((r) => r.json())
      .then(setProductions);
  }, []);

  const handleDelete = async (id) => {
    await fetch(`${API}/production-out/${id}`, {
      method: "DELETE",
    });

    setRecords((prev) =>
      prev.filter((r) => r.prod_out_id !== id)
    );
  };

  return (
    <MainLayout>
      <div className="flex justify-between mb-5">
        <h1 className="text-xl font-bold">Production Out</h1>

        <button
          onClick={() => {
            setEditingRecord(null);
            setIsOpen(true);
          }}
          className="bg-blue-900 text-white px-4 py-2 rounded"
        >
          + Add Production Out
        </button>
      </div>

      <ProductionOutTable
        records={records}
        handleDelete={handleDelete}
        setEditingRecord={setEditingRecord}
        setIsOpen={setIsOpen}
      />

      {isOpen && (
        <ProductionOutForm
          setIsOpen={setIsOpen}
          setRecords={setRecords}
          productions={productions}
          editingRecord={editingRecord}
          setEditingRecord={setEditingRecord}
        />
      )}
    </MainLayout>
  );
}