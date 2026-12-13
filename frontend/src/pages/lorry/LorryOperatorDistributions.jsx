import { useCallback, useEffect, useState } from "react";
import {
  getMyLorryDistributions,
} from "../../api/lorryApi";

export default function LorryOperatorDistributions() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const userId = user?.id;

  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");



  const loadDistributions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMyLorryDistributions(userId);
      setDistributions(response.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load distributions");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (userId) {
      loadDistributions();
    } else {
      setError("User not found. Please login again.");
      setLoading(false);
    }
  }, [userId, loadDistributions]);

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Distributions</h1>
        <p className="text-sm text-gray-500">
          Distributions created from your assigned lorry
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg bg-white shadow">
        {loading ? (
          <p className="p-6 text-center">Loading...</p>
        ) : error ? (
          <p className="p-6 text-center text-red-600">{error}</p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-100 text-gray-700">
              <tr>
                <th className="p-4">Date</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Book Invoice No</th>
                <th className="p-4">Products</th>
                <th className="p-4">Quantity</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {distributions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-6 text-center text-gray-500">
                    No distributions found
                  </td>
                </tr>
              ) : (
                distributions.map((item) => (
                  <tr
                    key={item.distribution_id}
                    className="border-t hover:bg-gray-50"
                  >
                    <td className="p-4">
                      {item.distribution_date
                        ? new Date(item.distribution_date).toLocaleDateString()
                        : "-"}
                    </td>
                    <td className="p-4">{item.customer_name}</td>
                    <td className="p-4">{item.book_invoice_no || "-"}</td>
                    <td className="p-4">{item.products || "-"}</td>
                    <td className="p-4">{item.total_quantity}</td>
                    <td className="p-4">
                      <button
                        onClick={() =>
                          (window.location.href = `/lorry-operator/distributions/edit/${item.distribution_id}`)
                        }
                        className="rounded bg-green-600 px-3 py-1 text-white hover:bg-green-700"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
