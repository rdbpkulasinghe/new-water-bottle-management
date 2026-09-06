export default function ProductionTable({
  productions = [],
  handleDelete,
  handleStatusChange,
  handleView,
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

  const confirmDelete = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this production?",
    );

    if (confirmed) {
      handleDelete(id);
    }
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow overflow-x-auto">
      <table className="w-full border-collapse table-fixed">
        {" "}
        <thead>
          <tr className="border-b bg-gray-100">
            <th className="p-3">ID</th>
            <th className="p-3">Date</th>
            <th className="p-3">Size</th>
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
              <td colSpan="8" className="text-center p-5">
                No Productions Found
              </td>
            </tr>
          ) : (
            productions.map((p) => (
              <tr key={p.prod_in_id} className="border-b">
                <td className="p-3">{p.prod_in_id}</td>
                <td className="p-3">{p.in_date?.split("T")[0]}</td>
                <td className="p-3">{p.size}</td>
                <td className="p-3">{p.shift_name}</td>
                <td className="p-3">{p.operator_name}</td>
                <td className="p-3">{p.remarks}</td>
                <td className="p-3 text-center">
                  <span
                    className={`${statusColor(p.status)} text-white text-xs px-3 py-1 rounded`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleView(p)}
                      className="bg-blue-600 text-white px-3 py-1 rounded"
                    >
                      View
                    </button>

                    {p.status === "PENDING" ? (
                      <button
                        onClick={() => confirmDelete(p.prod_in_id)}
                        className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded"
                      >
                        Delete
                      </button>
                    ) : (
                      <button
                        disabled
                        className="bg-gray-300 text-gray-600 px-3 py-1 rounded cursor-not-allowed"
                        title="Only pending production can be deleted"
                      >
                        Delete
                      </button>
                    )}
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
