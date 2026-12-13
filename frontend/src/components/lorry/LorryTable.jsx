export default function LorryTable({
  lorries,
  handleDelete,
  setEditingLorry,
  setIsOpen,
  onViewHistory,
  onSelectLorry,
}) {
  return (
    <div className="bg-white shadow rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-100 text-gray-600">
          <tr>
            <th className="p-3 text-left">ID</th>
            <th className="p-3 text-left">Lorry Number</th>
            <th className="p-3 text-left">Lorry Name</th>
            <th className="p-3 text-left">Driver Name</th>
            <th className="p-3 text-left">Driver Phone</th>
            <th className="p-3 text-left">Status</th>
            <th className="p-3 text-left">Actions</th>
          </tr>
        </thead>

        <tbody>
          {lorries.map((lorry) => (
            <tr key={lorry.lorry_id} className="border-t hover:bg-gray-50">
              <td className="p-3">{lorry.lorry_id}</td>
              <td className="p-3 font-medium">
                <button
                  onClick={() => onSelectLorry(lorry)}
                  className="text-blue-700 hover:underline font-semibold"
                >
                  {lorry.lorry_number}
                </button>
              </td>{" "}
              <td className="p-3">{lorry.lorry_name || "-"}</td>
              <td className="p-3">{lorry.driver_name || "-"}</td>
              <td className="p-3">{lorry.driver_phone || "-"}</td>
              <td className="p-3">
                <span
                  className={`px-2 py-1 rounded text-xs font-semibold ${
                    Number(lorry.is_active) === 1
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {Number(lorry.is_active) === 1 ? "ACTIVE" : "INACTIVE"}
                </span>
              </td>
              <td className="p-3 flex gap-2">
                <button
                  onClick={() => {
                    setEditingLorry(lorry);
                    setIsOpen(true);
                  }}
                  className="px-3 py-1 bg-yellow-500 text-white rounded"
                >
                  Edit
                </button>

                <button
                  onClick={() => handleDelete(lorry.lorry_id)}
                  className="px-3 py-1 bg-red-600 text-white rounded"
                >
                  Delete
                </button>
                <button
                  onClick={() => onViewHistory(lorry)}
                  className="px-3 py-1 bg-blue-600 text-white rounded"
                >
                  History
                </button>
              </td>
            </tr>
          ))}

          {lorries.length === 0 && (
            <tr>
              <td colSpan="7" className="p-4 text-center text-gray-500">
                No lorries found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
