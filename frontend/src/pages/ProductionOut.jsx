import { useState } from "react";
import MainLayout from "../layouts/MainLayout";
import ProductionOutForm from "../components/productiondetails/production_outForm";
import ProductionOutTable from "../components/productiondetails/production_outTable";

export default function ProductionOut() {
  const [records, setRecords] = useState([
    {
      id: 1,
      date: "2026-05-23",
      hour: "10:00",
      bottleSize: "5L",
      quantity: 500,
      notes: "Morning dispatch",
    },
  ]);

  const [isOpen, setIsOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [search, setSearch] = useState("");

  const filteredRecords = records.filter(
    (r) =>
      r.bottleSize.toLowerCase().includes(search.toLowerCase()) ||
      r.date.includes(search)
  );

  const handleDelete = (id) => {
    setRecords(records.filter((r) => r.id !== id));
  };

  const handleEdit = (record) => {
    setEditingRecord(record);
    setIsOpen(true);
  };

  return (
    <MainLayout>
      <div className="flex justify-between items-center mb-6">
        <input
          className="border p-2 rounded"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <button
          onClick={() => {
            setEditingRecord(null);
            setIsOpen(true);
          }}
          className="bg-blue-900 text-white px-4 py-2 rounded"
        >
          Add OUT Record
        </button>
      </div>

      <ProductionOutTable
        records={filteredRecords}
        handleEdit={handleEdit}
        handleDelete={handleDelete}
      />

      {isOpen && (
        <ProductionOutForm
          records={records}
          setRecords={setRecords}
          setIsOpen={setIsOpen}
          editingRecord={editingRecord}
          setEditingRecord={setEditingRecord}
        />
      )}
    </MainLayout>
  );
}