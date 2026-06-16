export default function SupplierTable({
  suppliers,
  onEdit,
  onDelete,
}) {
  return (
    <div className="overflow-x-auto bg-white rounded-xl shadow">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-gray-100">
            <th className="p-3 text-left">ID</th>
            <th className="p-3 text-left">Supplier Name</th>
            <th className="p-3 text-left">Contact Person</th>
            <th className="p-3 text-left">Phone</th>
            <th className="p-3 text-left">Email</th>
            <th className="p-3 text-left">Status</th>
            <th className="p-3 text-center">Actions</th>
          </tr>
        </thead>

        <tbody>
          {suppliers.map((supplier) => (
            <tr key={supplier.supplier_id} className="border-t">
              <td className="p-3">{supplier.supplier_id}</td>
              <td className="p-3">{supplier.supplier_name}</td>
              <td className="p-3">{supplier.contact_person}</td>
              <td className="p-3">{supplier.phone}</td>
              <td className="p-3">{supplier.email}</td>
              <td className="p-3">
                {supplier.is_active ? (
                  <span className="text-green-600 font-medium">
                    Active
                  </span>
                ) : (
                  <span className="text-red-600 font-medium">
                    Inactive
                  </span>
                )}
              </td>

              <td className="p-3 text-center">
                <button
                  onClick={() => onEdit(supplier)}
                  className="bg-yellow-500 text-white px-3 py-1 rounded mr-2"
                >
                  Edit
                </button>

                <button
                  onClick={() => onDelete(supplier.supplier_id)}
                  className="bg-red-600 text-white px-3 py-1 rounded"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}

          {suppliers.length === 0 && (
            <tr>
              <td
                colSpan="7"
                className="text-center p-4 text-gray-500"
              >
                No suppliers found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}