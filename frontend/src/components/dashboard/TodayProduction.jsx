export default function TodayProduction({ productions = [] }) {
  return (
    <div className="bg-white p-5 rounded-xl shadow">
      <h2 className="text-xl font-bold mb-4">Today's Production</h2>

      <table className="w-full">
        <thead>
          <tr className="bg-gray-100 border-b">
            <th className="p-3 text-left">ID</th>

            <th className="p-3 text-left">Date</th>

            <th className="p-3 text-left">Shift</th>

            <th className="p-3 text-left">Operator</th>

            <th className="p-3 text-left">Product</th>

            <th className="p-3 text-left">Size</th>

            <th className="p-3 text-left">Target</th>
          </tr>
        </thead>

        <tbody>
          {productions.length === 0 ? (
            <tr>
              <td colSpan="7" className="text-center p-5 text-gray-500">
                No Production Today
              </td>
            </tr>
          ) : (
            productions.map((p) => (
              <tr key={p.prod_in_id} className="border-b">
                <td className="p-3">#{p.prod_in_id}</td>

                <td className="p-3">{p.in_date?.split("T")[0]}</td>

                <td className="p-3">{p.shift_name || "-"}</td>

                <td className="p-3">{p.operator_name || "-"}</td>

                <td className="p-3">{p.product_name || "-"}</td>

                <td className="p-3">{p.size || "-"}</td>

                <td className="p-3 font-semibold">{p.target_quantity}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
