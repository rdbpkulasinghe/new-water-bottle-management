import { useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import { getMyLorryPendingPayments } from "../../api/lorryApi";
import LorryCollectionReminders from "./LorryCollectionReminders";
import { getMyAssignedLorry, getLorryStock } from "../../api/lorryApi";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

export default function LorryOperatorDashboard() {
  console.log("LORRY DASHBOARD COMPONENT RENDERED");
  const navigate = useNavigate();

  const [lorry, setLorry] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stock, setStock] = useState([]);
  const [pendingPayments, setPendingPayments] = useState(0);
  const [todaySales, setTodaySales] = useState(0);
  const [todayCollections, setTodayCollections] = useState(0);
  const [monthSales, setMonthSales] = useState(0);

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

  const productStock = Object.values(
    groupedStock.reduce((result, item) => {
      const productName = item.product_name || "Unknown";
      const size = item.size || "No Size";
      const key = `${productName}-${size}`;

      if (!result[key]) {
        result[key] = {
          name: `${productName} (${size})`,
          available: 0,
        };
      }

      result[key].available += Number(item.current_balance || 0);

      return result;
    }, {}),
  );

  const totalLoaded = groupedStock.reduce(
    (sum, item) => sum + Number(item.quantity_in || 0),
    0,
  );

  const totalSold = groupedStock.reduce(
    (sum, item) => sum + Number(item.quantity_out || 0),
    0,
  );

  const totalAvailable = groupedStock.reduce(
    (sum, item) => sum + Number(item.current_balance || 0),
    0,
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
          const pendingRes = await getMyLorryPendingPayments(user.id);
          setPendingPayments(Number(pendingRes.data?.pending_amount || 0));
          setTodaySales(Number(pendingRes.data?.today_sales || 0));
          setTodayCollections(Number(pendingRes.data?.today_collections || 0));
          setMonthSales(Number(pendingRes.data?.month_sales || 0));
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
      </div>

      {/* SUMMARY CARDS */}
      <div className="mt-6">
        <h2 className="mb-4 text-lg font-bold text-gray-800">
          Dashboard Overview
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <p className="text-sm font-medium text-gray-500">Total Loaded</p>
            <h2 className="mt-2 text-3xl font-bold text-blue-700">
              {totalLoaded}
            </h2>
            <p className="mt-1 text-xs text-gray-400">Bottles loaded</p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <p className="text-sm font-medium text-gray-500">
              Total Sold / Out
            </p>
            <h2 className="mt-2 text-3xl font-bold text-orange-600">
              {totalSold}
            </h2>
            <p className="mt-1 text-xs text-gray-400">Bottles distributed</p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <p className="text-sm font-medium text-gray-500">
              Available Bottles
            </p>
            <h2 className="mt-2 text-3xl font-bold text-green-700">
              {totalAvailable}
            </h2>
            <p className="mt-1 text-xs text-gray-400">Current lorry stock</p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <p className="text-sm font-medium text-gray-500">
              Pending Payments
            </p>
            <h2 className="mt-2 text-2xl font-bold text-purple-700">
              Rs.{" "}
              {pendingPayments.toLocaleString("en-LK", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </h2>
            <p className="mt-1 text-xs text-gray-400">Outstanding amount</p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <p className="text-sm font-medium text-gray-500">Today's Sales</p>
            <h2 className="mt-2 text-2xl font-bold text-blue-700">
              Rs.{" "}
              {todaySales.toLocaleString("en-LK", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </h2>
            <p className="mt-1 text-xs text-gray-400">Sales today</p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <p className="text-sm font-medium text-gray-500">
              Today's Collections
            </p>
            <h2 className="mt-2 text-2xl font-bold text-green-700">
              Rs.{" "}
              {todayCollections.toLocaleString("en-LK", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              Payments received today
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <p className="text-sm font-medium text-gray-500">
              This Month Sales
            </p>
            <h2 className="mt-2 text-2xl font-bold text-orange-700">
              Rs.{" "}
              {monthSales.toLocaleString("en-LK", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </h2>
            <p className="mt-1 text-xs text-gray-400">Monthly sales total</p>
          </div>
        </div>
      </div>

      {/* ASSIGNED LORRY */}
      {lorry && (
        <div className="mt-7 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
              <span className="text-2xl">🚚</span>
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                My Assigned Lorry
              </h2>
              <p className="text-sm text-slate-500">
                Your assigned vehicle details
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Lorry Number", value: lorry.lorry_number },
              { label: "Lorry Name", value: lorry.lorry_name || "-" },
              { label: "Driver", value: lorry.driver_name || "-" },
              { label: "Phone", value: lorry.driver_phone || "-" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {item.label}
                </p>
                <p className="mt-2 font-semibold text-slate-800">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* LORRY COLLECTION REMINDERS */}
      {lorry?.lorry_id && (
        <div className="mt-7">
          <LorryCollectionReminders lorryId={lorry.lorry_id} />
        </div>
      )}

      {/* PRODUCT STOCK CHART */}
      <div className="mt-7 w-full rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-800">
            Available Stock by Product
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Current available bottle quantities
          </p>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={productStock}
              margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
              barCategoryGap="45%"
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 12, fill: "#64748b" }}
              />
              <Tooltip />
              <Bar
                dataKey="available"
                fill="#2563eb"
                name="Available Stock"
                maxBarSize={45}
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* MY LORRY STOCK */}
      <div className="mt-7 overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-lg font-bold text-slate-800">My Lorry Stock</h2>
          <p className="mt-1 text-sm text-slate-500">
            Detailed stock information
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <th className="whitespace-nowrap px-5 py-4">Owner</th>
                <th className="whitespace-nowrap px-5 py-4">Product</th>
                <th className="whitespace-nowrap px-5 py-4">Size</th>
                <th className="whitespace-nowrap px-5 py-4">Batch Number</th>
                <th className="whitespace-nowrap px-5 py-4">Loaded Quantity</th>
                <th className="whitespace-nowrap px-5 py-4">Sold / Out</th>
                <th className="whitespace-nowrap px-5 py-4">Available</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {groupedStock.length > 0 ? (
                groupedStock.map((item) => (
                  <tr
                    key={item.lorry_stock_id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                      {item.owner_type}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-slate-800">
                      {item.product_name}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                      {item.size}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-slate-600">
                      {item.batch_number}
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-700">
                      {item.quantity_in}
                    </td>
                    <td className="px-5 py-4 text-sm text-orange-600">
                      {item.quantity_out}
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-green-700">
                      {item.current_balance}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan="7"
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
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
