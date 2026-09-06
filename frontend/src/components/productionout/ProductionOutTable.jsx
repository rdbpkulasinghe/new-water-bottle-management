export default function ProductionOutTable({
  records = [],
  handleDelete,
  setEditingRecord,
  setIsOpen,
}) {
  const getProductType = (type) => {
    if (type === 1 || type === "1") return "Label";
    if (type === 2 || type === "2") return "Bottle";
    return "-";
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow">
      <table className="w-full border-collapse table-fixed">
        <thead>
          <tr className="border-b">
            <th>Date & Time</th>
            <th>IN ID</th>
            <th>Size</th>

            <th>Product</th>
            <th>Remarks</th>
            <th>Qty</th>

            <th>Remaining</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {records.length === 0 ? (
            <tr>
              <td colSpan="7" className="text-center p-6 text-gray-500">
                No Production Out Records Found
              </td>
            </tr>
          ) : (
            records.map((r) => (
              <tr key={r.prod_out_id} className="border-b text-center">
                <td className="p-2">
                  {new Date(r.created_at).toLocaleString("en-GB", {
                    timeZone: "Asia/Colombo",
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                    hour12: true,
                  })}
                </td>

                <td className="p-2">#{r.prod_in_id}</td>

                <td className="p-2">{r.size}</td>

                <td className="p-2">{getProductType(r.product_type)}</td>

                <td className="p-2">{r.remarks || "-"}</td>

                <td className="p-2">{r.out_quantity}</td>

                <td className="p-2">{r.remaining_quantity}</td>

                <td className="p-2">
                  <div className="flex justify-center gap-2">
                    <button
                      onClick={() => {
                        setEditingRecord(r);
                        setIsOpen(true);
                      }}
                      className="bg-green-600 text-white px-3 py-1 rounded"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => {
                        const confirmed = window.confirm(
                          "Are you sure you want to delete this Production Out record?",
                        );

                        if (confirmed) {
                          handleDelete(r.prod_out_id);
                        }
                      }}
                      className="bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
