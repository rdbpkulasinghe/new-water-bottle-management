export default function ProductionTable({
  productions,
  handleDelete,
  handleStatusChange,
}) {
  // const statusColor = (status) => {
  //   switch (status) {
  //     case "PENDING":
  //       return "bg-yellow-500";
  //     case "IN_PROGRESS":
  //       return "bg-blue-500";
  //     case "COMPLETED":
  //       return "bg-green-600";
  //     case "CANCELLED":
  //       return "bg-red-500";
  //     default:
  //       return "bg-gray-400";
  //   }
  // };

  // const getNextStatus = (status) => {
  //   switch (status) {
  //     case "PENDING":
  //       return "IN_PROGRESS";
  //     case "IN_PROGRESS":
  //       return "COMPLETED";
  //     default:
  //       return status;
  //   }
  // };

  // const handleStatusClick = (p) => {
  //   if (p.status === "COMPLETED" || p.status === "CANCELLED") return;

  //   const nextStatus = getNextStatus(p.status);

  //   const confirmed = window.confirm(
  //     `Change status from ${p.status} to ${nextStatus}?`
  //   );

  //   if (confirmed) {
  //     handleStatusChange(p.prod_in_id, nextStatus);
  //   }
  // };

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
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b bg-gray-100">
            <th className="p-3">ID</th>
            <th className="p-3">Date</th>
            <th className="p-3">Shift</th>
            <th className="p-3">Operator</th>
            <th className="p-3">Remarks</th>
            <th className="p-3">Materials</th>
            {/* <th className="p-3">Status</th> */}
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
                <td className="p-3">
                  {p.items?.length > 0 ? (
                    <div className="space-y-1">
                      {p.items.map((item, index) => (
                        <div key={index} className="text-sm">
                          {item.material_name} - {item.quantity}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-gray-400 text-sm">No items</span>
                  )}
                </td>

                {/* STATUS COLUMN COMMENTED */}
                {/* 
                <td className="p-3">
                  <button
                    onClick={() => handleStatusClick(p)}
                    disabled={
                      p.status === "COMPLETED" || p.status === "CANCELLED"
                    }
                    className={`text-white px-3 py-1 rounded text-sm ${statusColor(
                      p.status
                    )} ${
                      p.status === "COMPLETED" || p.status === "CANCELLED"
                        ? "opacity-60 cursor-not-allowed"
                        : "cursor-pointer hover:opacity-80"
                    }`}
                  >
                    {p.status}
                  </button>
                </td>
                */}

                <td className="p-3">
                  <button
                    onClick={() => confirmDelete(p.prod_in_id)}
                    className="bg-red-600 text-white px-3 py-1 rounded"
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
