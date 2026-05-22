import MainLayout from "../layouts/MainLayout";

import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";

const productionData = [
  { month: "Jan", production: 400 },
  { month: "Feb", production: 300 },
  { month: "Mar", production: 500 },
  { month: "Apr", production: 700 },
  { month: "May", production: 600 },
];

const stockData = [
  { name: "Bottle", value: 400 },
  { name: "Caps", value: 300 },
  { name: "Labels", value: 200 },
  { name: "Packaging", value: 100 },
];

const COLORS = ["#1E3A8A", "#2563EB", "#60A5FA", "#93C5FD"];

export default function Reports() {
  return (
    <MainLayout>
      <div>
        <h1 className="text-3xl font-bold mb-6">Reports & Analytics</h1>

        {/* Summary Cards */}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <div className="bg-white p-5 rounded-2xl shadow-sm">
            <h2 className="text-gray-500">Total Production</h2>

            <p className="text-3xl font-bold mt-2">12,500</p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm">
            <h2 className="text-gray-500">Deliveries</h2>

            <p className="text-3xl font-bold mt-2">1,240</p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm">
            <h2 className="text-gray-500">Revenue</h2>

            <p className="text-3xl font-bold mt-2">Rs. 450K</p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm">
            <h2 className="text-gray-500">Low Stock Items</h2>

            <p className="text-3xl font-bold mt-2">5</p>
          </div>
        </div>

        {/* Charts */}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Production Chart */}

          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="text-xl font-semibold mb-5">Monthly Production</h2>

            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={productionData}>
                <XAxis dataKey="month" />

                <YAxis />

                <Tooltip />

                <Bar dataKey="production" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Stock Chart */}

          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="text-xl font-semibold mb-5">Material Stock</h2>

            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={stockData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  dataKey="value"
                  label
                >
                  {stockData.map((entry, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>

                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Reports */}

        <div className="bg-white rounded-2xl shadow-sm p-5">
          <h2 className="text-xl font-semibold mb-5">Recent Reports</h2>

          <div className="overflow-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3">Report Name</th>

                  <th className="text-left p-3">Date</th>

                  <th className="text-left p-3">Status</th>
                </tr>
              </thead>

              <tbody>
                <tr className="border-b">
                  <td className="p-3">Production Summary</td>

                  <td className="p-3">2026-05-20</td>

                  <td className="p-3">Completed</td>
                </tr>

                <tr className="border-b">
                  <td className="p-3">Delivery Report</td>

                  <td className="p-3">2026-05-19</td>

                  <td className="p-3">Completed</td>
                </tr>

                <tr className="border-b">
                  <td className="p-3">Stock Report</td>

                  <td className="p-3">2026-05-18</td>

                  <td className="p-3">Pending</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
