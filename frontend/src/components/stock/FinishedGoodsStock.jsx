import { useEffect, useState } from "react";
import { getFinishedGoodsStock } from "../../api/productionStockApi";
import Pagination from "../Pagination";

export default function FinishedGoodsStock() {
  const [stocks, setStocks] = useState([]);
  const [filter, setFilter] = useState("ALL");

  // ==============================
  // PAGINATION
  // ==============================
  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  useEffect(() => {
    loadStock();
  }, []);

  const loadStock = async () => {
    try {
      const res = await getFinishedGoodsStock();
      setStocks(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  // ==============================
  // FILTER STOCKS
  // ==============================
  const filteredStocks = stocks.filter((s) => {
    if (filter === "COMPANY") {
      return s.customer_id == null;
    }

    if (filter === "CUSTOMER") {
      return s.customer_id != null;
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

  return (
    <div className="p-6">
      {/* HEADER */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Finished Goods Stock</h1>

        <p className="text-gray-500 text-sm">Live stock tracking dashboard</p>
      </div>

      {/* FILTER */}
      <div className="bg-white p-4 rounded-xl shadow mb-6">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <label className="font-semibold text-gray-700">Stock Owner</label>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border p-2 rounded-lg w-full md:w-64"
          >
            <option value="ALL">All Stocks</option>
            <option value="COMPANY">Company</option>
            <option value="CUSTOMER">Customer</option>
          </select>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-4 rounded-xl shadow">
          <h3 className="text-gray-500 text-sm">Total Items</h3>

          <p className="text-2xl font-bold">{filteredStocks.length}</p>
        </div>

        <div className="bg-white p-4 rounded-xl shadow">
          <h3 className="text-gray-500 text-sm">Total Issued</h3>

          <p className="text-2xl font-bold">
            {filteredStocks.reduce(
              (sum, s) => sum + Number(s.out_quantity || 0),
              0,
            )}
          </p>
        </div>

        <div className="bg-white p-4 rounded-xl shadow">
          <h3 className="text-gray-500 text-sm">Total Balance</h3>

          <p className="text-2xl font-bold text-green-600">
            {filteredStocks.reduce(
              (sum, s) => sum + Number(s.current_balance || 0),
              0,
            )}
          </p>
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white shadow rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-100 text-gray-600 uppercase text-xs">
            <tr>
              <th className="p-3 text-left">Stock ID</th>
              <th className="p-3 text-left">Product</th>
              <th className="p-3 text-left">Size</th>
              <th className="p-3 text-left">Owner</th>
              <th className="p-3 text-left">Customer ID</th>
              <th className="p-3 text-left">Issued Qty</th>
              <th className="p-3 text-left">Current Balance</th>
              <th className="p-3 text-left">Status</th>
            </tr>
          </thead>

          <tbody>
            {filteredStocks.length === 0 ? (
              <tr>
                <td colSpan="8" className="text-center p-6 text-gray-500">
                  No Finished Goods Stock Found
                </td>
              </tr>
            ) : (
              currentStocks.map((s) => {
                const lowStock = Number(s.current_balance) < 20;

                const isCustomer = s.customer_id != null;

                return (
                  <tr key={s.stock_id} className="border-t hover:bg-gray-50">
                    {/* STOCK ID */}
                    <td className="p-3 font-medium">#{s.stock_id}</td>

                    {/* PRODUCT */}
                    <td className="p-3 font-medium">{s.product_name}</td>

                    {/* SIZE */}
                    <td className="p-3">{s.size || "-"}</td>

                    {/* OWNER */}
                    <td className="p-3">
                      {isCustomer ? (
                        <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-700">
                          {s.owner_name}
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs rounded bg-gray-100 text-gray-700">
                          Company
                        </span>
                      )}
                    </td>

                    {/* CUSTOMER ID */}
                    <td className="p-3">
                      {isCustomer ? (
                        <span className="font-semibold text-blue-600">
                          #{s.customer_id}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>

                    {/* ISSUED */}
                    <td className="p-3">{s.out_quantity}</td>

                    {/* BALANCE */}
                    <td
                      className={`p-3 font-bold ${
                        lowStock ? "text-red-500" : "text-green-600"
                      }`}
                    >
                      {s.current_balance}
                    </td>

                    {/* STATUS */}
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

      {/* PAGINATION */}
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
