export default function TodayProductionOut({ records = [] }) {
  const getProductType = (type) => {
    if (type === 1 || type === "1") return "Label";

    if (type === 2 || type === "2") return "Bottle";

    return "-";
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden w-full min-w-0">
      {/* HEADER */}

      <div className="px-4 sm:px-5 lg:px-6 py-4 sm:py-5 border-b border-gray-100">
        <h2 className="text-base sm:text-lg lg:text-xl font-semibold text-gray-800">
          Today's Production Out
        </h2>

        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Production output recorded today
        </p>
      </div>

      {/* TABLE */}

      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[750px]">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                Date
              </th>

              <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                IN ID
              </th>

              <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                Product
              </th>

              <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                Remarks
              </th>

              <th className="px-4 sm:px-5 py-3 text-right text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                Qty
              </th>

              <th className="px-4 sm:px-5 py-3 text-right text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                Remaining
              </th>
            </tr>
          </thead>

          <tbody>
            {records.length === 0 ? (
              <tr>
                <td
                  colSpan="6"
                  className="text-center px-4 sm:px-5 py-10 text-xs sm:text-sm text-gray-500"
                >
                  No Production Out Today
                </td>
              </tr>
            ) : (
              records.map((r) => (
                <tr
                  key={r.prod_out_id}
                  className="border-b border-gray-100 hover:bg-gray-50 transition"
                >
                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm text-gray-600 whitespace-nowrap">
                    {r.out_date?.split("T")[0] || "-"}
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm font-medium text-gray-700 whitespace-nowrap">
                    #{r.prod_in_id}
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 whitespace-nowrap">
                    <span
                      className={`inline-flex px-2 sm:px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-medium ${
                        getProductType(r.product_type) === "Label"
                          ? "bg-purple-50 text-purple-700"
                          : "bg-blue-50 text-blue-700"
                      }`}
                    >
                      {getProductType(r.product_type)}
                    </span>
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm text-gray-600 max-w-[220px] truncate">
                    {r.remarks || "-"}
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-right text-xs sm:text-sm font-semibold text-gray-800 whitespace-nowrap">
                    {Number(r.out_quantity || 0).toLocaleString()}
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-right text-xs sm:text-sm font-semibold text-gray-700 whitespace-nowrap">
                    {Number(r.remaining_quantity || 0).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
