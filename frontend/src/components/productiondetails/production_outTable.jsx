export default function ProductionOutTable({
  records,
  handleEdit,
  handleDelete,
}) {
  return (
    <div className="bg-white p-5 rounded-xl shadow">
      <table className="w-full">
        <thead>
          <tr className="border-b">
            <th className="text-left p-2">Date</th>
            <th className="text-left p-2">Hour</th>
            <th className="text-left p-2">Bottle Size</th>
            <th className="text-left p-2">Quantity OUT</th>
            <th className="text-left p-2">Notes</th>
            <th className="text-left p-2">Actions</th>
          </tr>
        </thead>

        <tbody>
          {records.length > 0 ? (
            records.map((r) => (
              <tr key={r.id} className="border-b">
                <td className="p-2">{r.date}</td>
                <td className="p-2">{r.hour}</td>
                <td className="p-2">{r.bottleSize}</td>
                <td className="p-2">{r.quantity}</td>
                <td className="p-2">{r.notes}</td>

                <td className="p-2 flex gap-2">
                  <button
                    onClick={() => handleEdit(r)}
                    className="bg-yellow-400 px-2 py-1 rounded"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(r.id)}
                    className="bg-red-500 text-white px-2 py-1 rounded"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td className="p-3 text-center text-gray-500" colSpan="6">
                No OUT records
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}