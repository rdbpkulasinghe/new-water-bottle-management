export default function MaterialTable({ materials, onEdit, onDelete }) {
  return (
    <div className="bg-white p-5 rounded-2xl shadow overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b">
            <th className="p-3">Name</th>
            <th className="p-3">Type</th>
            <th className="p-3">Size</th>
            <th className="p-3">Supplier</th>
            <th className="p-3">Price</th>
            <th className="p-3">Actions</th>
          </tr>
        </thead>

        <tbody>
          {materials.length === 0 ? (
            <tr>
              <td colSpan="6" className="text-center p-5 text-gray-500">
                No materials found
              </td>
            </tr>
          ) : (
            materials.map((m) => (
              <tr key={m.material_id} className="border-b hover:bg-gray-50">
                <td className="p-3">{m.material_name}</td>
                <td className="p-3">{m.material_type_name}</td>
                <td className="p-3">{m.size_name}</td>
                <td className="p-3">{m.supplier_name}</td>
                <td className="p-3">Rs. {m.unit_price}</td>

                <td className="p-3 flex gap-2">
                  <button
                    onClick={() => onEdit(m)}
                    className="bg-yellow-400 px-3 py-1 rounded"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => onDelete(m.material_id)}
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
