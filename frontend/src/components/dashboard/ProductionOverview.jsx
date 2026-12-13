import { useEffect, useState } from "react";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import { getProductionOverview } from "../../api/dashboardApi";

export default function ProductionOverview() {
  const [filter, setFilter] = useState("weekly");
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const loadProductionOverview = async () => {
      try {
        setLoading(true);

        const response = await getProductionOverview(filter);

        setData(response.data?.data || []);
      } catch (error) {
        console.error("Production Overview Error:", error);
        setData([]);
      } finally {
        setLoading(false);
      }
    };

    loadProductionOverview();
  }, [filter]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);

    if (filter === "weekly") {
      return date.toLocaleDateString("en-US", {
        weekday: "short",
      });
    }

    return date.toLocaleDateString("en-US", {
      day: "numeric",
    });
  };

  const CustomTooltip = ({ active, payload }) => {
    if (!active || !payload || !payload.length) {
      return null;
    }

    const date = payload[0]?.payload?.date;

    return (
      <div className="bg-white border border-gray-200 rounded-xl shadow-lg p-3 sm:p-4 min-w-[170px]">
        <p className="text-xs sm:text-sm font-semibold text-gray-800 mb-2">
          {date}
        </p>

        <p className="text-xs sm:text-sm text-blue-600">
          Production In:{" "}
          <span className="font-semibold">
            {Number(
              payload.find((item) => item.dataKey === "production_in")?.value ||
                0,
            ).toLocaleString()}
          </span>
        </p>

        <p className="text-xs sm:text-sm text-green-600 mt-1">
          Production Out:{" "}
          <span className="font-semibold">
            {Number(
              payload.find((item) => item.dataKey === "production_out")
                ?.value || 0,
            ).toLocaleString()}
          </span>
        </p>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5 lg:p-6 w-full min-w-0">
      {/* HEADER */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold text-gray-800">
            Production Overview
          </h2>

          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Production In vs Production Out
          </p>
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="
            w-full
            sm:w-auto
            border border-gray-200
            rounded-xl
            px-3 sm:px-4
            py-2.5
            text-sm
            font-medium
            text-gray-700
            bg-white
            focus:outline-none
            focus:ring-2
            focus:ring-blue-500
            cursor-pointer
          "
        >
          <option value="weekly">This Week</option>
          <option value="monthly">This Month</option>
        </select>
      </div>

      {/* LEGEND */}

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-4 sm:mt-5">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-blue-600" />

          <span className="text-xs sm:text-sm text-gray-600">
            Production In
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-green-500" />

          <span className="text-xs sm:text-sm text-gray-600">
            Production Out
          </span>
        </div>
      </div>

      {/* CHART */}

      <div
        className="w-full min-w-0 h-[240px] sm:h-[320px] lg:h-[360px] mt-3 sm:mt-4"
        style={{ width: "100%", minWidth: 0 }}
      >
        {" "}
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <p className="text-xs sm:text-sm text-gray-400 text-center">
              Loading production data...
            </p>
          </div>
        ) : data.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <p className="text-xs sm:text-sm text-gray-400 text-center">
              No production data available
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%" debounce={100}>
            {" "}
            <LineChart
              data={data}
              margin={{
                top: 10,
                right: 5,
                left: -20,
                bottom: 5,
              }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />

              <XAxis
                dataKey="date"
                tickFormatter={formatDate}
                axisLine={false}
                tickLine={false}
                tick={{
                  fontSize: 11,
                }}
                interval="preserveStartEnd"
              />

              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{
                  fontSize: 11,
                }}
                width={40}
                tickFormatter={(value) =>
                  value >= 1000 ? `${value / 1000}K` : value
                }
              />

              <Tooltip content={<CustomTooltip />} />

              <Line
                type="monotone"
                dataKey="production_in"
                name="Production In"
                stroke="#2563eb"
                strokeWidth={3}
                dot={{
                  r: 3,
                  strokeWidth: 2,
                  fill: "#fff",
                }}
                activeDot={{
                  r: 5,
                }}
              />

              <Line
                type="monotone"
                dataKey="production_out"
                name="Production Out"
                stroke="#22c55e"
                strokeWidth={3}
                dot={{
                  r: 3,
                  strokeWidth: 2,
                  fill: "#fff",
                }}
                activeDot={{
                  r: 5,
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
