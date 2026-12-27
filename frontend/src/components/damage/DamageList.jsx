
import { useEffect, useState } from "react";
import { getDamage } from "../../api/damageApi";
import Pagination from "../Pagination";

export default function DamageList() {
  const [damages, setDamages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  // FILTER STATES
  const [productionInId, setProductionInId] = useState("");
  const [distributionId, setDistributionId] = useState("");
  const [stage, setStage] = useState("");
  const [reason, setReason] = useState("");
  const [replacementStatus, setReplacementStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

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

  // FILTER DAMAGE RECORDS
  const filteredDamages = damages.filter((damage) => {
    const damageDate = damage.created_at
      ? String(damage.created_at).slice(0, 10)
      : "";

    return (
      (!productionInId ||
        String(damage.prod_in_id || "").includes(productionInId)) &&

      (!distributionId ||
        String(damage.distribution_id || "").includes(distributionId)) &&

      (!stage || damage.damage_stage === stage) &&

      (!reason ||
        (damage.damage_reason || "")
          .toLowerCase()
          .includes(reason.toLowerCase())) &&

      (!replacementStatus ||
        damage.replacement_status === replacementStatus) &&

      (!dateFrom || (damageDate && damageDate >= dateFrom)) &&

      (!dateTo || (damageDate && damageDate <= dateTo))
    );
  });

  const clearFilters = () => {
    setProductionInId("");
    setDistributionId("");
    setStage("");
    setReason("");
    setReplacementStatus("");
    setDateFrom("");
    setDateTo("");
    setCurrentPage(1);
  };

  const totalPages = Math.ceil(filteredDamages.length / rowsPerPage);

  const currentDamages = filteredDamages.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  return (
    <div className="pt-6">
      <div className="flex justify-between items-center mb-5">
        <h1 className="text-3xl font-bold">Damage Records</h1>

        <button
          onClick={loadDamage}
          className="bg-blue-900 hover:bg-blue-800 text-white px-4 py-2 rounded-lg"
        >
          Refresh
        </button>
      </div>

      {/* FILTER SECTION */}
      <div className="bg-white shadow rounded-lg p-5 mb-5">
        <h2 className="text-lg font-semibold mb-4">Filter Damage Records</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

          {/* PRODUCTION IN ID */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Production In ID
            </label>
            <input
              type="text"
              value={productionInId}
              onChange={(e) => {
                setProductionInId(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Enter Production In ID"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          {/* DISTRIBUTION ID */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Distribution ID
            </label>
            <input
              type="text"
              value={distributionId}
              onChange={(e) => {
                setDistributionId(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Enter Distribution ID"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          {/* DAMAGE STAGE */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Damage Stage
            </label>
            <select
              value={stage}
              onChange={(e) => {
                setStage(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">All Stages</option>
              {[...new Set(damages.map((d) => d.damage_stage).filter(Boolean))]
                .map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
            </select>
          </div>

          {/* DAMAGE REASON */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Damage Reason
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search reason"
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          {/* DATE FROM */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Date From
            </label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          {/* DATE TO */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Date To
            </label>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => {
                setDateTo(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full border rounded-lg px-3 py-2"
            />
          </div>

          {/* REPLACEMENT STATUS */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Replacement Status
            </label>
            <select
              value={replacementStatus}
              onChange={(e) => {
                setReplacementStatus(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">All Statuses</option>
              {[...new Set(
                damages.map((d) => d.replacement_status).filter(Boolean)
              )].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* CLEAR FILTERS */}
          <div className="flex items-end">
            <button
              onClick={clearFilters}
              className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-lg"
            >
              Clear Filters
            </button>
          </div>
        </div>

        <p className="text-sm text-gray-500 mt-4">
          Showing {filteredDamages.length} of {damages.length} records
        </p>
      </div>

      {/* DAMAGE TABLE */}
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
      ) : filteredDamages.length === 0 ? (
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
