export default function ProductionTable({
  filteredMaterials,
  handleEdit,
  handleDelete,
}) {
  return (
    <div className="bg-white rounded-2xl shadow-sm p-5 overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b bg-gray-100">
            <th className="text-left p-3">Date</th>
            <th className="text-left p-3">Material Type</th>
            <th className="text-left p-3">Bottle Size</th>
            <th className="text-left p-3">Label Type</th>
            <th className="text-left p-3">Lid Type</th>
            <th className="text-left p-3">Handle Type</th>
            <th className="text-left p-3">Quantity</th>
            <th className="text-left p-3">Price</th>
            <th className="text-left p-3">Actions</th>
          </tr>
        </thead>

        <tbody>
          {filteredMaterials.length > 0 ? (
            filteredMaterials.map((material) => (
              <tr key={material.id} className="border-b hover:bg-gray-50">
                <td className="p-3">{material.date}</td>
                <td className="p-3">{material.materialType}</td>
                <td className="p-3">{material.bottleSize}</td>
                <td className="p-3">{material.labelType}</td>
                <td className="p-3">{material.lidType}</td>
                <td className="p-3">{material.handleType}</td>
                <td className="p-3">{material.quantity}</td>
                <td className="p-3">Rs. {material.price}</td>

                <td className="p-3 flex gap-2">
                  <button
                    onClick={() => handleEdit(material)}
                    className="bg-yellow-400 px-3 py-1 rounded-lg"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(material.id)}
                    className="bg-red-500 text-white px-3 py-1 rounded-lg"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="10" className="text-center p-5 text-gray-500">
                No production records found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
