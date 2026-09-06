export default function TodayProduction({ productions = [] }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden w-full min-w-0">
      {/* HEADER */}

      <div className="px-4 sm:px-5 lg:px-6 py-4 sm:py-5 border-b border-gray-100">
        <h2 className="text-base sm:text-lg lg:text-xl font-semibold text-gray-800">
          Today's Production
        </h2>

        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Production entries recorded today
        </p>
      </div>

      {/* TABLE */}

      <div className="w-full overflow-x-auto">
        <table className="w-full min-w-[850px]">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                ID
              </th>

              <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                Date
              </th>

              <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                Shift
              </th>

              <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                Operator
              </th>

              <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                Product
              </th>

              <th className="px-4 sm:px-5 py-3 text-left text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                Size
              </th>

              <th className="px-4 sm:px-5 py-3 text-right text-[10px] sm:text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">
                Target
              </th>
            </tr>
          </thead>

          <tbody>
            {productions.length === 0 ? (
              <tr>
                <td
                  colSpan="7"
                  className="text-center px-4 sm:px-5 py-10 text-xs sm:text-sm text-gray-500"
                >
                  No Production Today
                </td>
              </tr>
            ) : (
              productions.map((p) => (
                <tr
                  key={p.prod_in_id}
                  className="border-b border-gray-100 hover:bg-gray-50 transition"
                >
                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm font-medium text-gray-700 whitespace-nowrap">
                    #{p.prod_in_id}
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm text-gray-600 whitespace-nowrap">
                    {p.in_date?.split("T")[0] || "-"}
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm text-gray-600 whitespace-nowrap">
                    {p.shift_name || "-"}
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm text-gray-600 max-w-[160px] truncate">
                    {p.operator_name || "-"}
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm font-medium text-gray-700 max-w-[180px] truncate">
                    {p.product_name || "-"}
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-xs sm:text-sm text-gray-600 whitespace-nowrap">
                    {p.size || "-"}
                  </td>

                  <td className="px-4 sm:px-5 py-3 sm:py-4 text-right text-xs sm:text-sm font-semibold text-gray-800 whitespace-nowrap">
                    {Number(p.target_quantity || 0).toLocaleString()}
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
