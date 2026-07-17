export default function ProductTable({
  products,
  handleDelete,
  setEditingProduct,
  setIsOpen,
  isAdmin,
}) {
  return (
    <div className="bg-white shadow rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-100 text-gray-600">
          <tr>
            <th className="p-3 text-left">ID</th>
            <th className="p-3 text-left">Product Name</th>
            <th className="p-3 text-left">Size</th>
            <th className="p-3 text-left">Status</th>

            {isAdmin && <th className="p-3 text-center">Actions</th>}
          </tr>
        </thead>

        <tbody>
          {products.map((p) => (
            <tr key={p.product_id} className="border-t hover:bg-gray-50">
              <td className="p-3">{p.product_id}</td>
              <td className="p-3 font-medium">{p.product_name}</td>
              <td className="p-3">{p.size}</td>

              <td className="p-3">
                {p.status ? (
                  <span className="text-green-600">Active</span>
                ) : (
                  <span className="text-red-600">Inactive</span>
                )}
              </td>

              {isAdmin && (
                <td className="p-3 text-center">
                  <button
                    onClick={() => {
                      setEditingProduct(p);
                      setIsOpen(true);
                    }}
                    className="bg-yellow-500 text-white px-3 py-1 rounded mr-2 hover:bg-yellow-600"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(p.product_id)}
                    className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700"
                  >
                    Delete
                  </button>
                </td>
              )}
            </tr>
          ))}

          {products.length === 0 && (
            <tr>
              <td
                colSpan={isAdmin ? 5 : 4}
                className="text-center p-4 text-gray-500"
              >
                No products found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
