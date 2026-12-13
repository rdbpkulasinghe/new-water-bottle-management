import { useEffect, useState } from "react";
import { getFinishedGoodsStock } from "../../api/productionStockApi";
import Pagination from "../Pagination";
import LorryLoadingForm from "../production/LorryLoadingForm";

export default function FinishedGoodsStock() {
  const [stocks, setStocks] = useState([]);
  const [showLorryLoading, setShowLorryLoading] = useState(false);
  const [filter, setFilter] = useState("ALL");

  // ==============================
  // PAGINATION
  // ==============================
  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  // ==============================
  // LOAD STOCK
  // ==============================
  useEffect(() => {
    loadStock();
  }, []);

  const loadStock = async () => {
    try {
      const res = await getFinishedGoodsStock();
      setStocks(res.data);
    } catch (err) {
      console.log("Finished Goods Stock Error:", err);
    }
  };

  // ==============================
  // FILTER STOCKS
  // ==============================
  const filteredStocks = stocks.filter((s) => {
    // ALL
    if (filter === "ALL") {
      return true;
    }

    // COMPANY
    if (filter === "COMPANY") {
      return s.filling_id == null && s.customer_id == null;
    }

    // CUSTOMER
    if (filter === "CUSTOMER") {
      return s.filling_id == null && s.customer_id != null;
    }

    // FILLING
    if (filter === "FILLING") {
      return s.filling_id != null;
    }

    return true;
  });

  // ==============================
  // RESET PAGE WHEN FILTER CHANGES
  // ==============================
  useEffect(() => {
    setCurrentPage(1);
  }, [filter]);

  // ==============================
  // PAGINATION
  // ==============================
  const totalPages = Math.ceil(filteredStocks.length / rowsPerPage);

  const currentStocks = filteredStocks.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  // ==============================
  // SUMMARY
  // ==============================
  const totalIssued = filteredStocks.reduce(
    (sum, s) => sum + Number(s.out_quantity || 0),
    0,
  );

  const totalBalance = filteredStocks.reduce(
    (sum, s) => sum + Number(s.current_balance || 0),
    0,
  );

  return (
    <div className="p-4 md:p-6">
      {/* ============================== */}
      {/* HEADER */}
      {/* ============================== */}
      <div className="mb-6 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold">Finished Goods Stock</h1>

          <p className="text-gray-500 text-sm mt-1">
            Live stock tracking dashboard
          </p>
        </div>
      </div>
      {showLorryLoading && (
        <LorryLoadingForm onClose={() => setShowLorryLoading(false)} />
      )}
      {/* ============================== */}
      {/* FILTER */}
      {/* ============================== */}
      <div className="bg-white p-4 rounded-xl shadow mb-6">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <label className="font-semibold text-gray-700">Stock Owner</label>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border border-gray-300 p-2 rounded-lg w-full md:w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">All Stocks</option>
            <option value="COMPANY">Company</option>
            <option value="CUSTOMER">Customer</option>
            <option value="FILLING">Filling</option>
          </select>
        </div>
      </div>

      {/* ============================== */}
      {/* SUMMARY CARDS */}
      {/* ============================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {/* TOTAL ITEMS */}
        <div className="bg-white p-4 rounded-xl shadow">
          <h3 className="text-gray-500 text-sm">Total Items</h3>

          <p className="text-2xl font-bold mt-1">{filteredStocks.length}</p>
        </div>

        {/* TOTAL ISSUED */}
        <div className="bg-white p-4 rounded-xl shadow">
          <h3 className="text-gray-500 text-sm">Total Issued</h3>

          <p className="text-2xl font-bold mt-1">{totalIssued}</p>
        </div>

        {/* TOTAL BALANCE */}
        <div className="bg-white p-4 rounded-xl shadow">
          <h3 className="text-gray-500 text-sm">Total Balance</h3>

          <p className="text-2xl font-bold text-green-600 mt-1">
            {totalBalance}
          </p>
        </div>
      </div>

      {/* ============================== */}
      {/* TABLE */}
      {/* ============================== */}
      <div className="bg-white shadow rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-sm">
            <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
              <tr>
                <th className="p-3 text-left">Stock ID</th>

                <th className="p-3 text-left">Product</th>

                <th className="p-3 text-left">Size</th>

                <th className="p-3 text-left">Owner</th>

                <th className="p-3 text-left">Filling ID</th>

                <th className="p-3 text-left">Customer ID</th>

                <th className="p-3 text-left">Issued Qty</th>

                <th className="p-3 text-left">Current Balance</th>

                <th className="p-3 text-left">Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredStocks.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center p-6 text-gray-500">
                    No Finished Goods Stock Found
                  </td>
                </tr>
              ) : (
                currentStocks.map((s) => {
                  const lowStock = Number(s.current_balance || 0) < 20;

                  const isFilling = s.filling_id != null;

                  const isCustomer = s.customer_id != null;

                  return (
                    <tr key={s.stock_id} className="border-t hover:bg-gray-50">
                      {/* ============================== */}
                      {/* STOCK ID */}
                      {/* ============================== */}
                      <td className="p-3 font-medium">#{s.stock_id}</td>

                      {/* ============================== */}
                      {/* PRODUCT */}
                      {/* ============================== */}
                      <td className="p-3 font-medium">
                        {s.product_name || "-"}
                      </td>

                      {/* ============================== */}
                      {/* SIZE */}
                      {/* ============================== */}
                      <td className="p-3">{s.size || "-"}</td>

                      {/* ============================== */}
                      {/* OWNER */}
                      {/* ============================== */}
                      <td className="p-3">
                        {isFilling ? (
                          <span className="px-2 py-1 text-xs rounded bg-purple-100 text-purple-700 font-medium">
                            Filling
                          </span>
                        ) : isCustomer ? (
                          <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-700 font-medium">
                            {s.owner_name || "Customer"}
                          </span>
                        ) : (
                          <span className="px-2 py-1 text-xs rounded bg-gray-100 text-gray-700 font-medium">
                            Company
                          </span>
                        )}
                      </td>

                      {/* ============================== */}
                      {/* FILLING ID */}
                      {/* ============================== */}
                      <td className="p-3">
                        {isFilling ? (
                          <span className="font-semibold text-purple-600">
                            {s.filling_id}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>

                      {/* ============================== */}
                      {/* CUSTOMER ID */}
                      {/* ============================== */}
                      <td className="p-3">
                        {isCustomer ? (
                          <span className="font-semibold text-blue-600">
                            #{s.customer_id}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>

                      {/* ============================== */}
                      {/* ISSUED QTY */}
                      {/* ============================== */}
                      <td className="p-3">{s.out_quantity || 0}</td>

                      {/* ============================== */}
                      {/* CURRENT BALANCE */}
                      {/* ============================== */}
                      <td
                        className={`p-3 font-bold ${
                          lowStock ? "text-red-500" : "text-green-600"
                        }`}
                      >
                        {s.current_balance || 0}
                      </td>

                      {/* ============================== */}
                      {/* STATUS */}
                      {/* ============================== */}
                      <td className="p-3">
                        {lowStock ? (
                          <span className="px-2 py-1 text-xs rounded bg-red-100 text-red-600">
                            Low Stock
                          </span>
                        ) : (
                          <span className="px-2 py-1 text-xs rounded bg-green-100 text-green-700">
                            OK
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ============================== */}
      {/* PAGINATION */}
      {/* ============================== */}
      {totalPages > 0 && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      )}
    </div>
  );
}
