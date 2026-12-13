import { useEffect, useState } from "react";
import { getLorryOperatorHistory } from "../../api/lorryApi";

export default function LorryOperatorHistory({ lorry, onClose }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const res = await getLorryOperatorHistory(lorry.lorry_id);
        setHistory(res.data);
      } catch (err) {
        setError("Failed to load operator history");
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, [lorry.lorry_id]);

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-xl w-[700px] max-w-[95%]">
        <h2 className="text-xl font-bold mb-4">
          Operator History - {lorry.lorry_number}
        </h2>

        {loading && <p>Loading...</p>}
        {error && <p className="text-red-600">{error}</p>}

        {!loading && !error && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-3 text-left">Operator</th>
                  <th className="p-3 text-left">Assigned Date</th>
                  <th className="p-3 text-left">End Date</th>
                  <th className="p-3 text-left">Working Days</th>
                </tr>
              </thead>

              <tbody>
                {history.map((item) => (
                  <tr key={item.history_id} className="border-t">
                    <td className="p-3">{item.username}</td>
                    <td className="p-3">
                      {new Date(item.assigned_date).toLocaleString()}
                    </td>
                    <td className="p-3">
                      {item.end_date
                        ? new Date(item.end_date).toLocaleString()
                        : "Currently Assigned"}
                    </td>
                    <td className="p-3">{item.working_days} days</td>
                  </tr>
                ))}

                {history.length === 0 && (
                  <tr>
                    <td colSpan="4" className="p-4 text-center">
                      No operator history found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex justify-end mt-4">
          <button
            onClick={onClose}
            className="bg-gray-500 text-white px-4 py-2 rounded"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}