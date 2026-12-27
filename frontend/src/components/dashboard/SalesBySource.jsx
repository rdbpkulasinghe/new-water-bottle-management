export default function SalesBySource({ sales = [] }) {
  const formatCurrency = (value) =>
    `Rs. ${Number(value || 0).toLocaleString("en-US")}`;

  return (
    <div className="bg-white p-4 sm:p-5 rounded-xl shadow-sm border border-gray-200">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center">
          <svg
            className="w-5 h-5 text-blue-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M3 3v18h18M7 14l4-4 4 4 6-7"
            />
          </svg>
        </div>

        <h2 className="text-xl font-bold text-gray-800">Sales by Source</h2>
      </div>

      {/* Summary Cards */}
      {sales.length === 0 ? (
        <p className="text-center text-gray-500 py-8">
          No sales data available
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {sales.map((item, index) => {
            const isFactory = item.source_name?.toLowerCase() === "factory";

            return (
              <div
                key={item.lorry_id ?? item.source_name ?? index}
                className={`rounded-xl border p-4 ${
                  isFactory
                    ? "bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-100"
                    : "bg-gradient-to-br from-purple-50 to-violet-50 border-purple-100"
                }`}
              >
                {/* Source */}
                <div className="flex items-center gap-2 mb-3 flex-wrap">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                      isFactory
                        ? "bg-blue-100 text-blue-700"
                        : "bg-purple-100 text-purple-700"
                    }`}
                  >
                    <svg
                      className="w-5 h-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M3 21h18M5 21V7l7-4v18m7 0V11l-7-4"
                      />
                    </svg>
                  </div>

                  <h3 className="text-base font-bold text-gray-800">
                    {item.source_name}
                  </h3>

                  {isFactory && (
                    <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-semibold">
                      Main Source
                    </span>
                  )}
                </div>

                {/* Total Sales */}
                <p className="text-2xl font-extrabold text-gray-900 break-words">
                  {formatCurrency(item.total_sales)}
                </p>

                <p className="text-xs text-gray-500 mt-1">Total Sales</p>

                {/* All Time Paid / Pending */}
                <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-gray-200">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-600 mb-1">Paid</p>
                    <p className="text-sm font-bold text-green-700 break-words">
                      {formatCurrency(item.paid_amount)}
                    </p>
                  </div>

                  <div className="min-w-0 border-l border-gray-200 pl-3">
                    <p className="text-xs text-gray-600 mb-1">Pending</p>
                    <p className="text-sm font-bold text-red-600 break-words">
                      {formatCurrency(item.pending_amount)}
                    </p>
                  </div>
                </div>

                {/* Today's Summary */}
                <div className="mt-3 pt-3 border-t border-gray-300">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-blue-700">📅</span>
                    <h4 className="text-sm font-bold text-gray-800">
                      Today's Summary
                    </h4>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="bg-white/70 rounded-lg p-2 min-w-0">
                      <p className="text-xs text-gray-600 mb-1">Sales</p>
                      <p className="text-xs sm:text-sm font-bold text-blue-700 break-words">
                        {formatCurrency(item.today_sales)}
                      </p>
                    </div>

                    <div className="bg-green-50 rounded-lg p-2 min-w-0">
                      <p className="text-xs text-gray-600 mb-1">Paid</p>
                      <p className="text-xs sm:text-sm font-bold text-green-700 break-words">
                        {formatCurrency(item.today_paid)}
                      </p>
                    </div>

                    <div className="bg-red-50 rounded-lg p-2 min-w-0">
                      <p className="text-xs text-gray-600 mb-1">Pending</p>
                      <p className="text-xs sm:text-sm font-bold text-red-600 break-words">
                        {formatCurrency(item.today_pending)}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
