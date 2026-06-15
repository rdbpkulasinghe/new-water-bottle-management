export default function ProductionTable({
  productions,
  handleDelete,
  handleStatusChange,
}) {
  const statusColor = (status) => {
    switch (status) {
      case "PENDING":
        return "bg-yellow-500";
      case "IN_PROGRESS":
        return "bg-blue-500";
      case "COMPLETED":
        return "bg-green-600";
      case "CANCELLED":
        return "bg-red-500";
      default:
        return "bg-gray-400";
    }
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b bg-gray-100">
            <th className="p-3">ID</th>
            <th className="p-3">Date</th>
            <th className="p-3">Shift</th>
            <th className="p-3">Operator</th>
            <th className="p-3">Remarks</th>
            <th className="p-3">Status</th>
            <th className="p-3">Action</th>
          </tr>
        </thead>

        <tbody>
          {productions.length === 0 ? (
            <tr>
              <td colSpan="7" className="text-center p-5">
                No Productions Found
              </td>
            </tr>
          ) : (
            productions.map((p) => (
              <tr key={p.prod_in_id} className="border-b">
                <td className="p-3">{p.prod_in_id}</td>

                <td className="p-3">{p.in_date?.split("T")[0]}</td>

                <td className="p-3">{p.shift_name}</td>

                <td className="p-3">{p.operator_name}</td>

                <td className="p-3">{p.remarks}</td>

                {/* STATUS */}
                <td className="p-3">
                  <div className="flex flex-col gap-2">
                    <span
                      className={`text-white px-2 py-1 rounded text-sm w-fit ${statusColor(
                        p.status,
                      )}`}
                    >
                      {p.status}
                    </span>

                    <select
                      value={p.status}
                      onChange={(e) =>
                        handleStatusChange(p.prod_in_id, e.target.value)
                      }
                      className="border p-1 rounded text-sm"
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </div>
                </td>

                {/* ACTION */}
                <td className="p-3">
                  <button
                    onClick={() => handleDelete(p.prod_in_id)}
                    className="bg-red-500 text-white px-3 py-1 rounded"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
