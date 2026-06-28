import { useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";
import { getFinishedGoodsStock } from "../api/productionStockApi";

export default function FinishedGoodsStock() {
  const [stocks, setStocks] = useState([]);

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

  return (
    <MainLayout>
      <div className="p-6 bg-gray-50 min-h-screen">
        {/* HEADER */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800">
            Finished Goods Stock
          </h1>
          <p className="text-gray-500 text-sm">Live stock tracking dashboard</p>
        </div>

        {/* CARDS SUMMARY */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-4 rounded-xl shadow">
            <h3 className="text-gray-500 text-sm">Total Items</h3>
            <p className="text-2xl font-bold">{stocks.length}</p>
          </div>

          <div className="bg-white p-4 rounded-xl shadow">
            <h3 className="text-gray-500 text-sm">Total Issued</h3>
            <p className="text-2xl font-bold">
              {stocks.reduce((sum, s) => sum + Number(s.out_quantity || 0), 0)}
            </p>
          </div>

          <div className="bg-white p-4 rounded-xl shadow">
            <h3 className="text-gray-500 text-sm">Total Balance</h3>
            <p className="text-2xl font-bold text-green-600">
              {stocks.reduce(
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
                <th className="p-3 text-left">ID</th>
                <th className="p-3 text-left">Product</th>
                <th className="p-3 text-left">Size</th>
                <th className="p-3 text-left">Issued Qty</th>
                <th className="p-3 text-left">Current Balance</th>
                <th className="p-3 text-left">Status</th>
              </tr>
            </thead>

            <tbody>
              {stocks.map((s) => {
                const lowStock = s.current_balance < 20;

                return (
                  <tr
                    key={s.stock_id}
                    className="border-t hover:bg-gray-50 transition"
                  >
                    <td className="p-3">{s.stock_id}</td>
                    <td className="p-3 font-medium">{s.product_name}</td>
                    <td className="p-3">{s.size || "-"}</td>
                    <td className="p-3">{s.out_quantity}</td>
                    <td
                      className={`p-3 font-bold ${
                        lowStock ? "text-red-500" : "text-green-600"
                      }`}
                    >
                      {s.current_balance}
                    </td>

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
              })}
            </tbody>
          </table>
        </div>
      </div>
    </MainLayout>
  );
}
