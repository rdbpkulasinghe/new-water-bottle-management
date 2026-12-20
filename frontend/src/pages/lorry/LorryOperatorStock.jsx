import { useEffect, useState } from "react";
import { getMyAssignedLorry, getLorryStock } from "../../api/lorryApi";

export default function LorryOperatorStock() {
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStock = async () => {
      try {
        const user = JSON.parse(localStorage.getItem("user"));

        if (!user?.id) return;

        const lorryRes = await getMyAssignedLorry(user.id);

        if (lorryRes.data?.lorry_id) {
          const stockRes = await getLorryStock({
            lorry_id: lorryRes.data.lorry_id,
          });

          setStock(stockRes.data || []);
        }
      } catch (error) {
        console.error("Lorry Stock Error:", error);
      } finally {
        setLoading(false);
      }
    };

    loadStock();
  }, []);

  if (loading) {
    return <div className="p-6">Loading stock...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Lorry Stock</h1>
        <div className="mb-6 flex flex-wrap gap-3">
          <button
            onClick={() =>
              (window.location.href = "/lorry-operator/distribution")
            }
            className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
          >
            + Distribution
          </button>

          <button
            onClick={() =>
              (window.location.href = "/lorry-operator/shop-return")
            }
            className="rounded-lg bg-green-600 px-5 py-2 text-white hover:bg-green-700"
          >
            + Shop Return
          </button>
        </div>
      </div>
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-100">
              <th className="border p-3">Owner</th>
              <th className="border p-3">Product</th>
              <th className="border p-3">Size</th>
              <th className="border p-3">Batch Number</th>
              <th className="border p-3">Loaded Quantity</th>
              <th className="border p-3">Sold / Out</th>
              <th className="border p-3">Available</th>
            </tr>
          </thead>

          <tbody>
            {stock.length > 0 ? (
              stock.map((item) => (
                <tr key={item.lorry_stock_id}>
                  <td className="border p-3">{item.owner_type}</td>
                  <td className="border p-3">{item.product_name}</td>
                  <td className="border p-3">{item.size}</td>
                  <td className="border p-3">{item.batch_number}</td>
                  <td className="border p-3">{item.quantity_in}</td>
                  <td className="border p-3">{item.quantity_out}</td>
                  <td className="border p-3">{item.current_balance}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="7" className="text-center p-4">
                  No stock available
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
