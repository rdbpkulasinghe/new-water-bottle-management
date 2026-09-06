import { useEffect, useState } from "react";
import { getRecentDistributions } from "../../api/dashboardApi";

export default function RecentDistributionsTable() {
  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadRecentDistributions = async () => {
    try {
      setLoading(true);

      const response = await getRecentDistributions();

      if (response.data?.success) {
        setDistributions(response.data.data || []);
      } else {
        setDistributions([]);
      }
    } catch (error) {
      console.error("Failed to load recent distributions:", error);
      setDistributions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecentDistributions();
  }, []);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden h-full w-full min-w-0">
      {/* HEADER */}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-gray-100">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-semibold text-gray-800">
            Recent Distributions
          </h2>

          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Latest distribution records
          </p>
        </div>

        <span className="text-xs sm:text-sm text-gray-500 whitespace-nowrap">
          {distributions.length} Records
        </span>
      </div>

      {/* CONTENT */}

      {loading ? (
        <div className="flex justify-center items-center py-10 px-4">
          <p className="text-xs sm:text-sm text-gray-500 text-center">
            Loading distributions...
          </p>
        </div>
      ) : distributions.length === 0 ? (
        <div className="flex justify-center items-center py-10 px-4">
          <p className="text-xs sm:text-sm text-gray-500 text-center">
            No recent distributions found.
          </p>
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[650px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                  #
                </th>

                <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                  Invoice No
                </th>

                <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                  Customer
                </th>

                <th className="px-4 sm:px-5 py-3 text-center text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                  Quantity
                </th>

                <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                  Date
                </th>
              </tr>
            </thead>

            <tbody>
              {distributions.map((item, index) => (
                <tr
                  key={item.distribution_id}
                  className="border-b border-gray-100 hover:bg-gray-50 transition"
                >
                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm text-gray-500 whitespace-nowrap">
                    {index + 1}
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
                    <span className="text-xs sm:text-sm font-medium text-blue-600">
                      {item.invoice_number || "-"}
                    </span>
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm text-gray-700 max-w-[200px] truncate">
                    {item.customer_name || "-"}
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-center whitespace-nowrap">
                    <span className="inline-flex px-2 sm:px-2.5 py-1 rounded-full bg-gray-100 text-xs sm:text-sm font-medium text-gray-700">
                      {Number(item.total_quantity ?? 0).toLocaleString()}
                    </span>
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm text-gray-600 whitespace-nowrap">
                    {item.distribution_date
                      ? new Date(item.distribution_date).toLocaleDateString(
                          "en-GB",
                        )
                      : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
