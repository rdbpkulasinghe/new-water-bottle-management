import { useEffect, useState } from "react";

export default function ProductionOutForm({
  setIsOpen,
  records,
  setRecords,
  editingRecord,
  setEditingRecord,
}) {
  const [formData, setFormData] = useState({
    date: "",
    hour: "",
    bottleSize: "",
    quantity: "",
    notes: "",
  });

  useEffect(() => {
    if (editingRecord) {
      setFormData(editingRecord);
    }
  }, [editingRecord]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editingRecord) {
      setRecords(
        records.map((r) =>
          r.id === editingRecord.id ? { ...formData, id: r.id } : r
        )
      );
      setEditingRecord(null);
    } else {
      setRecords([...records, { id: Date.now(), ...formData }]);
    }

    setIsOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center">
      <div className="bg-white p-6 rounded-xl w-full max-w-md">
        <h2 className="text-xl font-bold mb-4">
          {editingRecord ? "Edit Production OUT" : "Add Production OUT"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-3">

          <input
            type="date"
            name="date"
            value={formData.date}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          />

          <input
            type="time"
            name="hour"
            value={formData.hour}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          />

          <select
            name="bottleSize"
            value={formData.bottleSize}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          >
            <option value="">Select Bottle Size</option>
            <option value="500ml">500ml</option>
            <option value="1L">1L</option>
            <option value="5L">5L</option>
            <option value="19L">19L</option>
          </select>

          <input
            type="number"
            name="quantity"
            placeholder="Quantity OUT"
            value={formData.quantity}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          />

          <textarea
            name="notes"
            placeholder="Notes"
            value={formData.notes}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-4 py-2 bg-gray-300 rounded"
            >
              Cancel
            </button>

            <button className="px-4 py-2 bg-blue-900 text-white rounded">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}