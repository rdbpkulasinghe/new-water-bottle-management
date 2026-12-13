import { useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";

import { getMyAssignedLorry, getLorryStock } from "../../api/lorryApi";

export default function LorryOperatorDashboard() {
  console.log("LORRY DASHBOARD COMPONENT RENDERED");
  const navigate = useNavigate();

  const [lorry, setLorry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stock, setStock] = useState([]);

  const groupedStock = Object.values(
    stock.reduce((groups, item) => {
      const key = [
        item.owner_type,
        item.product_id || item.product_name,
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

  // LOGOUT
  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role_id");

    navigate("/", { replace: true });
  }, [navigate]);

  // GET ASSIGNED LORRY
  useEffect(() => {
    const checkAssignedLorry = async () => {
      console.log("LORRY DASHBOARD MOUNTED");
      try {
        const user = JSON.parse(localStorage.getItem("user"));

        if (!user?.id) {
          handleLogout();
          return;
        }

        const res = await getMyAssignedLorry(user.id);

        if (res.data) {
          setLorry(res.data);

          const stockRes = await getLorryStock({
            lorry_id: res.data.lorry_id,
          });

          setStock(stockRes.data || []);
        } else {
          handleLogout();
        }
      } catch (err) {
        console.error("Assigned Lorry Error:", err);
      } finally {
        setLoading(false);
      }
    };

    checkAssignedLorry();
  }, [handleLogout]);

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-blue-900">
          Lorry Operator Dashboard
        </h1>

        <button
          onClick={handleLogout}
          className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-lg font-semibold"
        >
          Logout
        </button>
      </div>

      {/* ASSIGNED LORRY */}
      {lorry && (
        <div className="mt-6 rounded-lg border bg-white p-5 shadow">
          <h2 className="text-lg font-semibold">My Assigned Lorry</h2>

          <p className="mt-2">Lorry Number: {lorry.lorry_number}</p>

          <p>Lorry Name: {lorry.lorry_name || "-"}</p>

          <p>Driver: {lorry.driver_name || "-"}</p>

          <p>Phone: {lorry.driver_phone || "-"}</p>
        </div>
      )}
      {/* MY LORRY STOCK */}
      <div className="mt-6 rounded-lg border bg-white p-5 shadow">
        <h2 className="text-lg font-semibold text-blue-900">My Lorry Stock</h2>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left">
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
              {groupedStock.length > 0 ? (
                groupedStock.map((item) => (
                  <tr key={item.lorry_stock_id}>
                    <td className="border p-3">{item.owner_type}</td>
                    <td className="border p-3">{item.product_name}</td>
                    <td className="border p-3">{item.size}</td>
                    <td className="border p-3">{item.batch_number}</td>
                    <td className="border p-3">{item.quantity_in}</td>
                    <td className="border p-3">{item.quantity_out}</td>
                    <td className="border p-3 font-semibold">
                      {item.current_balance}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="border p-4 text-center">
                    No stock available
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
