import { useState } from "react";
import {
  getDamageByProductionIn,
  updateDamageReplacementStatus,
} from "../../api/damageApi";
export default function ProductionOutTable({
  records = [],
  handleDelete,
  setEditingRecord,
  setIsOpen,
}) {
  const getProductType = (type) => {
    if (type === 1 || type === "1") return "Label";
    if (type === 2 || type === "2") return "Bottle";
    return "-";
  };

  const [showDamageModal, setShowDamageModal] = useState(false);
  const [damageRecords, setDamageRecords] = useState([]);
  const [damageLoading, setDamageLoading] = useState(false);

  const openDamageDetails = async (prodInId) => {
    setShowDamageModal(true);
    setDamageLoading(true);
    setDamageRecords([]);

    try {
      const response = await getDamageByProductionIn(prodInId);
      setDamageRecords(response.data);
    } catch (error) {
      console.error("Damage details error:", error);
      alert("Unable to load damage details");
    } finally {
      setDamageLoading(false);
    }
  };

  const handleReplacementStatusChange = async (damageId, status) => {
    try {
      await updateDamageReplacementStatus(damageId, status);

      setDamageRecords((prev) =>
        prev.map((record) =>
          record.damage_id === damageId
            ? { ...record, replacement_status: status }
            : record,
        ),
      );
    } catch (error) {
      console.error("Replacement status update error:", error);
      alert("Unable to update replacement status");
    }
  };

  const getDamageAction = (action) => {
    const actions = {
      1: "Return to Supplier",
      2: "Move to Damage Stock",
      3: "Write Off / Dispose",
    };

    return actions[action] || "-";
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow">
      <table className="w-full border-collapse table-fixed">
        <thead>
          <tr className="border-b">
            <th>Date & Time</th>
            <th>IN ID</th>
            <th>Size</th>

            <th>Product</th>
            <th>Remarks</th>
            <th>Qty</th>

            <th>Remaining</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {records.length === 0 ? (
            <tr>
              <td colSpan="8" className="text-center p-6 text-gray-500">
                No Production Out Records Found
              </td>
            </tr>
          ) : (
            records.map((r) => (
              <tr key={r.prod_out_id} className="border-b text-center">
                <td className="p-2">
                  {new Date(r.created_at).toLocaleString("en-GB", {
                    timeZone: "Asia/Colombo",
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true,
                  })}
                </td>

                <td className="p-2">#{r.prod_in_id}</td>

                <td className="p-2">{r.size}</td>

                <td className="p-2">{getProductType(r.product_type)}</td>

                <td className="p-2">{r.remarks || "-"}</td>

                <td className="p-2">{r.out_quantity}</td>

                <td className="p-2">
                  <button
                    type="button"
                    onClick={() => openDamageDetails(r.prod_in_id)}
                    className={
                      Number(r.damage_quantity) > 0
                        ? "bg-orange-100 text-orange-700 font-bold px-3 py-1 rounded hover:bg-orange-200 cursor-pointer"
                        : "text-gray-700"
                    }
                  >
                    {r.remaining_quantity}
                  </button>
                </td>
                <td className="p-2">
                  <div className="flex justify-center gap-2">
                    <button
                      onClick={() => {
                        setEditingRecord(r);
                        setIsOpen(true);
                      }}
                      className="bg-green-600 text-white px-3 py-1 rounded"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => {
                        const confirmed = window.confirm(
                          "Are you sure you want to delete this Production Out record?",
                        );

                        if (confirmed) {
                          handleDelete(r.prod_out_id);
                        }
                      }}
                      className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      {showDamageModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl max-h-[85vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-5">
              <h2 className="text-xl font-bold">Damage Details</h2>

              <button
                onClick={() => setShowDamageModal(false)}
                className="text-red-600 text-2xl font-bold"
              >
                &times;
              </button>
            </div>

            {damageLoading ? (
              <p className="text-center py-8">Loading...</p>
            ) : damageRecords.length === 0 ? (
              <p className="text-center py-8 text-gray-500">
                No Damage Records Found
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="p-3">Damage Stage</th>
                      <th className="p-3">Damage Reason</th>
                      <th className="p-3">Quantity</th>
                      <th className="p-3">Damage Action</th>
                      <th className="p-3">Replacement Status</th>
                      <th className="p-3">Remarks</th>
                    </tr>
                  </thead>

                  <tbody>
                    {damageRecords.map((damage) => (
                      <tr
                        key={damage.damage_id}
                        className="border-b text-center"
                      >
                        <td className="p-3">{damage.damage_stage}</td>
                        <td className="p-3">{damage.damage_reason}</td>
                        <td className="p-3">{damage.quantity}</td>
                        <td className="p-3">
                          {getDamageAction(damage.damage_action)}
                        </td>
                        <td className="p-3">
                          <select
                            value={damage.replacement_status || "Pending"}
                            onChange={(e) =>
                              handleReplacementStatusChange(
                                damage.damage_id,
                                e.target.value,
                              )
                            }
                            className="border rounded px-2 py-1"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Done">Done</option>
                            <option value="Not Done">Not Done</option>
                          </select>
                        </td>
                        <td className="p-3">{damage.remarks || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end mt-5">
              <button
                onClick={() => setShowDamageModal(false)}
                className="bg-gray-600 text-white px-5 py-2 rounded"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
