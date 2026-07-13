import { useEffect, useState } from "react";
import api from "../../api/axios";
import AdminLayout from "../../pages/admin/AdminLayout";

export default function AdRawMaterialStock() {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStocks();
  }, []);

  const fetchStocks = async () => {
    try {
      const res = await api.get("/raw-material-stock");
      setStocks(res.data);
    } catch (err) {
      console.log("Error fetching stock:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="bg-white p-6 rounded-lg shadow">
        <h1 className="text-2xl font-bold mb-6">Raw Material Stock</h1>

        <div className="overflow-x-auto">
          <table className="w-full border border-gray-200">
            <thead className="bg-blue-900 text-white">
              <tr>
                <th className="p-3 text-left">ID</th>
                <th className="p-3 text-left">Material</th>

                <th className="p-3 text-left">Size</th>
                <th className="p-3 text-left">Unit</th>
                <th className="p-3 text-left">Total In</th>
                <th className="p-3 text-left">Issued</th>
                <th className="p-3 text-left">Balance</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center p-6">
                    Loading...
                  </td>
                </tr>
              ) : stocks.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center p-6">
                    No stock available
                  </td>
                </tr>
              ) : (
                stocks.map((item) => (
                  <tr key={item.stock_id} className="border-b hover:bg-gray-50">
                    <td className="p-3">{item.material_id}</td>

                    <td className="p-3">{item.material_name}</td>

                    <td className="p-3">{item.size_name}</td>

                    <td className="p-3">{item.unit}</td>

                    <td className="p-3">{item.total_in_qty}</td>

                    <td className="p-3">{item.total_issue_qty}</td>

                    <td
                      className={`p-3 font-bold ${
                        item.current_balance < 100
                          ? "text-red-600"
                          : "text-green-600"
                      }`}
                    >
                      {item.current_balance}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
