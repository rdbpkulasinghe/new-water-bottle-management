
import { useEffect, useState } from "react";
import { getRawMaterialStock } from "../../api/rawMaterialStockApi";

export default function InventoryAlerts() {
  const [lowStockItems, setLowStockItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadLowStockItems = async () => {
    try {
      setLoading(true);
      setError(false);

      const res = await getRawMaterialStock();
      const stocks = Array.isArray(res.data) ? res.data : [];

      const lowStock = stocks.filter(
        (stock) =>
          stock.owner_type === "company" &&
          Number(stock.current_balance) <= 1000
      );

      setLowStockItems(lowStock);
    } catch (err) {
      console.error("Inventory Alerts Error:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLowStockItems();
  }, []);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5">

      {/* HEADER */}
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-red-50 rounded-lg flex items-center justify-center">
            <svg
              className="w-5 h-5 text-red-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 9v4m0 4h.01M10.3 3.86L1.82 18a2 2 0 001.7 3h16.96a2 2 0 001.7-3L13.7 3.86a2 2 0 00-3.4 0z"
              />
            </svg>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-gray-800">
            Inventory Alerts
          </h2>
        </div>

        {!loading && !error && (
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              lowStockItems.length > 0
                ? "bg-red-100 text-red-700"
                : "bg-green-100 text-green-700"
            }`}
          >
            {lowStockItems.length} Alerts
          </span>
        )}
      </div>

      <p className="text-xs text-gray-500 mb-4">
        Low stock items · Company stock
      </p>

      {/* LOADING */}
      {loading ? (
        <div className="py-10 text-center">
          <div className="animate-spin w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full mx-auto mb-2" />
          <p className="text-sm text-gray-500">
            Loading inventory...
          </p>
        </div>
      ) : error ? (
        /* ERROR */
        <div className="bg-red-50 rounded-xl p-5 text-center">
          <p className="text-sm text-red-600 font-medium">
            Unable to load inventory alerts.
          </p>

          <button
            onClick={loadLowStockItems}
            className="mt-2 text-sm font-semibold text-blue-600 hover:underline"
          >
            Try Again
          </button>
        </div>
      ) : lowStockItems.length === 0 ? (
        /* ALL STOCK HEALTHY */
        <div className="bg-green-50 border border-green-100 rounded-xl p-6 flex items-center gap-4">
          <div className="w-12 h-12 shrink-0 bg-green-100 rounded-full flex items-center justify-center">
            <svg
              className="w-7 h-7 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <div>
            <h3 className="text-base font-bold text-green-800">
              All Stock Levels are Healthy!
            </h3>
            <p className="text-sm text-green-700 mt-1">
              All company raw materials have sufficient stock.
            </p>
          </div>
        </div>
      ) : (
        /* LOW STOCK ITEMS */
        <div
          className={`grid grid-cols-1 ${
            lowStockItems.length > 1 ? "sm:grid-cols-2" : ""
          } gap-3`}
        >
          {lowStockItems.map((stock, index) => {
            const balance = Math.max(
              0,
              Number(stock.current_balance) || 0
            );

            const percentage = Math.min(
              (balance / 1000) * 100,
              100
            );

            return (
              <div
                key={stock.stock_id || stock.material_id || index}
                className="bg-red-50/60 border border-red-100 rounded-xl p-4 hover:border-red-200 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-gray-800 break-words">
                      {stock.material_name}
                    </h3>

                    <p className="text-xs text-gray-500 mt-1">
                      Company Raw Material
                    </p>
                  </div>

                  <span className="shrink-0 inline-flex items-center gap-1.5 bg-red-100 text-red-700 px-2.5 py-1 rounded-full text-xs font-semibold">
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full" />
                    Low Stock
                  </span>
                </div>

                <div className="flex items-baseline gap-2 mt-4">
                  <p className="text-3xl font-extrabold text-gray-900">
                    {balance.toLocaleString("en-US")}
                  </p>

                  <p className="text-sm text-gray-500">
                    {stock.unit || "pcs"} remaining
                  </p>
                </div>

                {/* STOCK LEVEL INDICATOR */}
                <div className="mt-4">
                  <div className="flex justify-between text-xs mb-2">
                    <span className="font-medium text-gray-600">
                      Stock Level
                    </span>
                    <span className="font-semibold text-red-600">
                      {Math.round(percentage)}%
                    </span>
                  </div>

                  <div className="w-full h-2.5 bg-red-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-500 rounded-full transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <p className="text-xs text-gray-500 mt-2">
                    Reorder threshold: 1,000 {stock.unit || "pcs"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
