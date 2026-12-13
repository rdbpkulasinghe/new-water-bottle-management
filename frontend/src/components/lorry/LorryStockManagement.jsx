import React, { useEffect, useState, useCallback } from "react";
import { getLorries, getLorryStock } from "../../api/lorryApi";
import { Navigate } from "react-router-dom";

const LorryStockManagement = () => {
  const [lorries, setLorries] = useState([]);
  const [stock, setStock] = useState([]);
  const [lorryId, setLorryId] = useState("");
  const [ownerType, setOwnerType] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const user = JSON.parse(localStorage.getItem("user") || "null");
  const roleId = Number(localStorage.getItem("role_id") || user?.role_id);

  const loadLorries = useCallback(async () => {
    try {
      const response = await getLorries();
      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.lorries || [];

      setLorries(data);
    } catch (error) {
      console.error("Lorry loading error:", error);
      setError("Failed to load lorries.");
    }
  }, []);

  const loadStock = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {};

      if (lorryId) params.lorry_id = lorryId;
      if (ownerType) params.owner_type = ownerType;

      const response = await getLorryStock(params);

      const data = Array.isArray(response.data)
        ? response.data
        : response.data?.stock || [];

      setStock(data);
    } catch (error) {
      console.error("Lorry stock loading error:", error);
      setError("Failed to load lorry stock. Please try again.");
      setStock([]);
    } finally {
      setLoading(false);
    }
  }, [lorryId, ownerType]);

  useEffect(() => {
    loadLorries();
  }, [loadLorries]);

  useEffect(() => {
    loadStock();
  }, [loadStock]);

  const groupedStock = Object.values(
    stock.reduce((groups, item) => {
      const key = [
        item.lorry_id,
        item.owner_type,
        item.product_id,
        item.size || "",
      ].join("-");

      if (!groups[key]) {
        groups[key] = {
          ...item,
          quantity_in: 0,
          quantity_out: 0,
          current_balance: 0,
        };
      }

      groups[key].quantity_in += Number(item.quantity_in || 0);
      groups[key].quantity_out += Number(item.quantity_out || 0);
      groups[key].current_balance += Number(item.current_balance || 0);

      return groups;
    }, {}),
  );

  const totalQuantity = groupedStock.reduce(
    (total, item) => total + Number(item.current_balance || 0),
    0,
  );

  const totalLoaded = groupedStock.reduce(
    (total, item) => total + Number(item.quantity_in || 0),
    0,
  );

  const totalOut = groupedStock.reduce(
    (total, item) => total + Number(item.quantity_out || 0),
    0,
  );

  if (![1, 2, 4].includes(roleId)) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-6">
      {/* HEADER */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-blue-900 md:text-3xl">
            Lorry Stock Management
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage and monitor stock loaded into lorries
          </p>
        </div>

        <button
          onClick={loadStock}
          disabled={loading}
          className="rounded-lg bg-blue-900 px-5 py-2.5 font-semibold text-white shadow hover:bg-blue-800 disabled:opacity-50"
        >
          {loading ? "Loading..." : "↻ Refresh Stock"}
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-blue-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">
            Total Available Stock
          </p>

          <h2 className="mt-2 text-3xl font-bold text-blue-900">
            {totalQuantity.toLocaleString()}
          </h2>

          <p className="mt-1 text-xs text-gray-400">Current stock balance</p>
        </div>

        <div className="rounded-xl border border-green-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">
            Total Loaded Quantity
          </p>

          <h2 className="mt-2 text-3xl font-bold text-green-700">
            {totalLoaded.toLocaleString()}
          </h2>

          <p className="mt-1 text-xs text-gray-400">Total quantity loaded</p>
        </div>

        <div className="rounded-xl border border-orange-100 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Total Sold / Out</p>

          <h2 className="mt-2 text-3xl font-bold text-orange-600">
            {totalOut.toLocaleString()}
          </h2>

          <p className="mt-1 text-xs text-gray-400">
            Quantity distributed from lorries
          </p>
        </div>
      </div>

      {/* FILTER SECTION */}
      <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-bold text-gray-800">
          Filter Lorry Stock
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Select Lorry
            </label>

            <select
              value={lorryId}
              onChange={(e) => setLorryId(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-700 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All Lorries</option>

              {lorries.map((lorry) => (
                <option key={lorry.lorry_id} value={lorry.lorry_id}>
                  {lorry.lorry_number}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Stock Owner
            </label>

            <select
              value={ownerType}
              onChange={(e) => setOwnerType(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-700 outline-none transition focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">All Owners</option>
              <option value="COMPANY">Company</option>
              <option value="CUSTOMER">Customer</option>
              <option value="FILLING">Filling</option>
            </select>
          </div>
        </div>
      </div>

      {/* STOCK TABLE */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-col gap-1 border-b border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-blue-900">
              Lorry Stock Details
            </h2>

            <p className="text-sm text-gray-500">
              Stock details by lorry, owner and batch
            </p>
          </div>

          <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-800">
            {stock.length} Records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] border-collapse text-left">
            <thead className="bg-gray-50">
              <tr className="text-xs uppercase tracking-wide text-gray-600">
                <th className="border-b px-5 py-4">Lorry Number</th>
                <th className="border-b px-5 py-4">Owner</th>
                <th className="border-b px-5 py-4">Product</th>
                <th className="border-b px-5 py-4">Size</th>
                <th className="border-b px-5 py-4">Batch Number</th>
                <th className="border-b px-5 py-4 text-right">Loaded</th>
                <th className="border-b px-5 py-4 text-right">Sold / Out</th>
                <th className="border-b px-5 py-4 text-right">Available</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td
                    colSpan="8"
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    Loading lorry stock...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan="8"
                    className="px-5 py-12 text-center text-red-600"
                  >
                    {error}
                  </td>
                </tr>
              ) : stock.length === 0 ? (
                <tr>
                  <td
                    colSpan="8"
                    className="px-5 py-12 text-center text-gray-500"
                  >
                    No lorry stock found.
                  </td>
                </tr>
              ) : (
                groupedStock.map((item) => (
                  <tr
                    key={item.lorry_stock_id}
                    className="transition hover:bg-blue-50/50"
                  >
                    <td className="whitespace-nowrap px-5 py-4 font-semibold text-blue-900">
                      {item.lorry_number}
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                        {item.owner_type}
                      </span>
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-800">
                      {item.product_name}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {item.size || "-"}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {item.batch_number || "-"}
                    </td>

                    <td className="px-5 py-4 text-right text-gray-700">
                      {item.quantity_in}
                    </td>

                    <td className="px-5 py-4 text-right text-orange-600">
                      {item.quantity_out}
                    </td>

                    <td className="px-5 py-4 text-right font-bold text-green-700">
                      {item.current_balance}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LorryStockManagement;
