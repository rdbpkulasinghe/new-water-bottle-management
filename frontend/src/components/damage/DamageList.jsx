
import { useEffect, useState } from "react";
import { getDamage } from "../../api/damageApi";
import Pagination from "../Pagination";

export default function DamageList() {
  const [damages, setDamages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  useEffect(() => {
    loadDamage();
  }, []);

  const loadDamage = async () => {
    try {
      setLoading(true);
      setError("");

      const res = await getDamage();

      setDamages(res.data.data || []);
    } catch (err) {
      console.error("Load Damage Error:", err);
      setError("Failed to load damage records.");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleString();
  };

  const totalPages = Math.ceil(damages.length / rowsPerPage);

  const currentDamages = damages.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  return (
    <div className="pt-6">
      <div className="flex justify-between items-center mb-5">
        <h1 className="text-3xl font-bold">Damage Records</h1>
      </div>

      {loading ? (
        <p className="text-center py-8">Loading damage records...</p>
      ) : error ? (
        <div className="text-center py-8">
          <p className="text-red-600 mb-3">{error}</p>
          <button
            onClick={loadDamage}
            className="bg-blue-900 text-white px-4 py-2 rounded-lg"
          >
            Try Again
          </button>
        </div>
      ) : damages.length === 0 ? (
        <p className="text-center py-8 text-gray-500">
          No damage records found.
        </p>
      ) : (
        <>
          <div className="overflow-x-auto bg-white rounded-lg shadow">
            <table className="min-w-max w-full text-sm text-left">
              <thead className="bg-gray-100 text-gray-700">
                <tr>
                  {[
                    "Damage ID",
                    "Stage",
                    "Reason",
                    "Quantity",
                    "Action",
                    "Production In ID",
                    "Production Out ID",
                    "Distribution ID",
                    "Product ID",
                    "Material ID",
                    "Stock ID",
                    "Customer ID",
                    "Replacement Status",
                    "Remarks",
                    "Created At",
                  ].map((heading) => (
                    <th key={heading} className="px-4 py-3 whitespace-nowrap">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {currentDamages.map((damage) => (
                  <tr
                    key={damage.damage_id}
                    className="border-b hover:bg-gray-50"
                  >
                    <td className="px-4 py-3">{damage.damage_id}</td>
                    <td className="px-4 py-3">{damage.damage_stage || "-"}</td>
                    <td className="px-4 py-3">{damage.damage_reason || "-"}</td>
                    <td className="px-4 py-3">{damage.quantity ?? "-"}</td>
                    <td className="px-4 py-3">{damage.damage_action ?? "-"}</td>
                    <td className="px-4 py-3">{damage.prod_in_id ?? "-"}</td>
                    <td className="px-4 py-3">{damage.prod_out_id ?? "-"}</td>
                    <td className="px-4 py-3">{damage.distribution_id ?? "-"}</td>
                    <td className="px-4 py-3">{damage.product_id ?? "-"}</td>
                    <td className="px-4 py-3">{damage.material_id ?? "-"}</td>
                    <td className="px-4 py-3">{damage.stock_id ?? "-"}</td>
                    <td className="px-4 py-3">{damage.customer_id ?? "-"}</td>
                    <td className="px-4 py-3">
                      {damage.replacement_status || "-"}
                    </td>
                    <td className="px-4 py-3">{damage.remarks || "-"}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {formatDate(damage.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </div>
        </>
      )}
    </div>
  );
}
