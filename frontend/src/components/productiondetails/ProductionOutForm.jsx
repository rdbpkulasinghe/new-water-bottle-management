import { useEffect, useState } from "react";
import {
  createProductionOut,
  updateProductionOut,
  getProductionOut,
} from "../../api/productionOutApi";

export default function ProductionOutForm({
  setIsOpen,
  setRecords,
  productions,
  editingRecord,
  setEditingRecord,
}) {
  const [formData, setFormData] = useState({
    prod_in_id: "",
    product_id: "",
    product_type: "",
    out_quantity: "",
    remarks: "",
  });

  // ✅ ERROR STATE
  const [error, setError] = useState("");

  useEffect(() => {
    if (editingRecord) {
      setFormData({
        prod_in_id: editingRecord.prod_in_id || "",
        product_type: editingRecord.product_type || "",
        out_quantity: editingRecord.out_quantity || "",
        remarks: editingRecord.remarks || "",
      });
    }
  }, [editingRecord]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const payload = {
      ...formData,
      out_date: new Date().toISOString().split("T")[0],
    };

    try {
      if (editingRecord) {
        await updateProductionOut(editingRecord.prod_out_id, payload);
      } else {
        await createProductionOut(payload);
      }

      const res = await getProductionOut();

      setRecords(res.data);

      setIsOpen(false);
      setEditingRecord(null);
    } catch (err) {
      setError(err.response?.data?.message || "Server Error");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center">
      <div className="bg-white p-6 rounded-xl w-[450px]">
        <h2 className="text-xl font-bold mb-4">
          {editingRecord ? "Edit Production Out" : "Add Production Out"}
        </h2>

        {/* ✅ ERROR MESSAGE */}
        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* IN ID */}
          <select
            name="prod_in_id"
            value={formData.prod_in_id}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          >
            <option value="">Select Production IN</option>
            {productions.map((p) => (
              <option key={p.prod_in_id} value={p.prod_in_id}>
                #{p.prod_in_id} | Target: {p.target_quantity}
              </option>
            ))}
          </select>

          {/* PRODUCT TYPE */}
          <select
            name="product_type"
            value={formData.product_type}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            required
          >
            <option value="">Select Product Type</option>
            <option value={1}>Label</option>
            <option value={2}>Bottle</option>
          </select>

          {/* OUT QUANTITY */}
          <input
            type="number"
            name="out_quantity"
            value={formData.out_quantity}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            placeholder="Out Quantity"
            required
          />

          {/* REMARKS */}
          <textarea
            name="remarks"
            value={formData.remarks}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            placeholder="Remarks"
          />

          {/* BUTTONS */}
          <div className="flex justify-end gap-3 mt-4">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setEditingRecord(null);
              }}
              className="bg-gray-400 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bg-blue-900 text-white px-4 py-2 rounded"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
