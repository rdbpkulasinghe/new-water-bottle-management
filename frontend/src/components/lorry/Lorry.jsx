import { useEffect, useState } from "react";

import LorryForm from "./LorryForm";
import LorryTable from "./LorryTable";

import { getLorries, deleteLorry } from "../../api/lorryApi";
import LorryOperatorHistory from "./LorryOperatorHistory";

export default function Lorry() {
  const [lorries, setLorries] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [editingLorry, setEditingLorry] = useState(null);
  const [historyLorry, setHistoryLorry] = useState(null);
  //const [selectedLorry, setSelectedLorry] = useState(null);

  useEffect(() => {
    loadLorries();
  }, []);

  const loadLorries = async () => {
    try {
      const res = await getLorries();
      setLorries(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this lorry?")) return;

    try {
      await deleteLorry(id);

      setLorries((prev) =>
        prev.map((lorry) =>
          lorry.lorry_id === id ? { ...lorry, is_active: 0 } : lorry,
        ),
      );
    } catch (err) {
      console.log(err);
      alert(err.response?.data?.message || "Delete failed");
    }
  };

  return (
    <div className="pt-6">
      <div className="flex justify-between items-center mb-5">
        <h1 className="text-3xl font-bold">Lorries</h1>

        <button
          onClick={() => {
            setEditingLorry(null);
            setIsOpen(true);
          }}
          className="bg-blue-900 hover:bg-blue-800 text-white px-4 py-2 rounded-lg"
        >
          + Add Lorry
        </button>
      </div>

      <LorryTable
        lorries={lorries}
        handleDelete={handleDelete}
        setEditingLorry={setEditingLorry}
        setIsOpen={setIsOpen}
        onViewHistory={setHistoryLorry}
        //onSelectLorry={setSelectedLorry}
      />

      {isOpen && (
        <LorryForm
          setIsOpen={setIsOpen}
          setLorries={setLorries}
          editingLorry={editingLorry}
          setEditingLorry={setEditingLorry}
        />
      )}
      {historyLorry && (
        <LorryOperatorHistory
          lorry={historyLorry}
          onClose={() => setHistoryLorry(null)}
        />
      )}
    </div>
  );
}
