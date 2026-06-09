export default function MaterialTable({ materials, onEdit, onDelete }) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-5 overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b">
            <th className="text-left p-3">Name</th>
            <th className="text-left p-3">Category</th>
            <th className="text-left p-3">Quantity</th>
            <th className="text-left p-3">Supplier</th>
            <th className="text-left p-3">Price</th>
            <th className="text-left p-3">Received Date</th>
            <th className="text-left p-3">Description</th>
            <th className="text-left p-3">Actions</th>
          </tr>
        </thead>

        <tbody>
          {materials.length === 0 ? (
            <tr>
              <td colSpan="8" className="text-center p-5 text-gray-500">
                No materials found
              </td>
            </tr>
          ) : (
            materials.map((material) => (
              <tr key={material.id} className="border-b hover:bg-gray-50">
                <td className="p-3">{material.name}</td>
                <td className="p-3">{material.category}</td>
                <td className="p-3">{material.quantity}</td>
                <td className="p-3">{material.supplier}</td>
                <td className="p-3">Rs. {material.unit_price}</td>
                <td className="p-3">{material.received_date}</td>
                <td className="p-3">{material.description}</td>

                <td className="p-3 flex gap-2">
                  <button
                    onClick={() => onEdit(material)}
                    className="bg-yellow-400 px-3 py-1 rounded-lg"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => onDelete(material.id)}
                    className="bg-red-500 text-white px-3 py-1 rounded-lg"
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
