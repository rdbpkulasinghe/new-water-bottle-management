export default function FinancialSummary({ summary }) {
  const items = [
    ["Today's Sales", summary.today_sales],
    ["Monthly Sales", summary.monthly_sales],
    ["Total Sales", summary.total_sales],
    ["Pending Payments", summary.pending_amount],
    ["Today's Collections", summary.today_collections],
  ];

  return (
    <div>
      <h2 className="text-xl font-bold mb-4">Financial Summary</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {items.map(([title, amount]) => (
          <div key={title} className="bg-white p-4 rounded-xl shadow">
            <p className="text-gray-500 text-sm">{title}</p>
            <h3 className="text-xl font-bold mt-2">
              Rs. {Number(amount || 0).toLocaleString()}
            </h3>
          </div>
        ))}
      </div>
    </div>
  );
}