export default function TodayDistribution({ distribution }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5 lg:p-6 h-full w-full min-w-0">
      {/* HEADER */}

      <div className="flex items-start justify-between gap-3 mb-4 sm:mb-5">
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-semibold text-gray-800">
            Today's Distribution
          </h3>

          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Distribution summary for today
          </p>
        </div>

        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
          <svg
            className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
            />
          </svg>
        </div>
      </div>

      {/* STATS */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3 sm:gap-4">
        <div className="bg-blue-50 rounded-xl p-3.5 sm:p-4">
          <p className="text-xs sm:text-sm text-blue-600 font-medium">
            Total Orders
          </p>

          <p className="text-xl sm:text-2xl font-bold text-gray-800 mt-1.5 sm:mt-2">
            {Number(distribution?.total_orders || 0).toLocaleString()}
          </p>
        </div>

        <div className="bg-green-50 rounded-xl p-3.5 sm:p-4">
          <p className="text-xs sm:text-sm text-green-600 font-medium">
            Total Quantity
          </p>

          <p className="text-xl sm:text-2xl font-bold text-gray-800 mt-1.5 sm:mt-2">
            {Number(distribution?.total_quantity || 0).toLocaleString()}
          </p>

          <p className="text-[11px] sm:text-xs text-gray-500 mt-1">Bottles</p>
        </div>
      </div>
    </div>
  );
}
