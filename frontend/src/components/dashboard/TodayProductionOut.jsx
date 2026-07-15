export default function TodayProductionOut({ records = [] }) {
  const getProductType = (type) => {
    if (type === 1 || type === "1") return "Label";

    if (type === 2 || type === "2") return "Bottle";

    return "-";
  };

  return (
    <div className="bg-white rounded-xl shadow p-5">
      <h2 className="text-xl font-bold mb-4">Today's Production Out</h2>

      <table className="w-full">
        <thead>
          <tr className="border-b bg-gray-100">
            <th className="p-3">Date</th>

            <th className="p-3">IN ID</th>

            <th className="p-3">Product</th>
            <th className="p-3">Remarks</th>

            <th className="p-3">Qty</th>

            <th className="p-3">Remaining</th>
          </tr>
        </thead>

        <tbody>
          {records.length === 0 ? (
            <tr>
              <td colSpan="6" className="text-center p-5 text-gray-500">
                No Production Out Today
              </td>
            </tr>
          ) : (
            records.map((r) => (
              <tr key={r.prod_out_id} className="border-b text-center">
                <td className="p-3">{r.out_date?.split("T")[0]}</td>

                <td className="p-3">#{r.prod_in_id}</td>

                <td className="p-3">{getProductType(r.product_type)}</td>
                <td className="p-3">{r.remarks || "-"}</td>

                <td className="p-3">{r.out_quantity}</td>

                <td className="p-3">{r.remaining_quantity}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
