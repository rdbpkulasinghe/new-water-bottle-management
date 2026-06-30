export default function CustomerTable({
  customers,
  handleDelete,
  setEditingCustomer,
  setIsOpen,
}) {
  return (
    <div className="bg-white shadow rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-100 text-gray-600">
          <tr>
            <th className="p-3 text-left">ID</th>
            <th className="p-3 text-left">Name</th>
            <th className="p-3 text-left">Contact</th>
            <th className="p-3 text-left">Phone</th>
            <th className="p-3 text-left">Email</th>
            <th className="p-3 text-left">Actions</th>
          </tr>
        </thead>

        <tbody>
          {customers.map((c) => (
            <tr key={c.customer_id} className="border-t hover:bg-gray-50">
              <td className="p-3">{c.customer_id}</td>
              <td className="p-3 font-medium">{c.customer_name}</td>
              <td className="p-3">{c.contact_person}</td>
              <td className="p-3">{c.phone}</td>
              <td className="p-3">{c.email}</td>

              <td className="p-3 flex gap-2">
                <button
                  onClick={() => {
                    setEditingCustomer(c);
                    setIsOpen(true);
                  }}
                  className="px-3 py-1 bg-yellow-500 text-white rounded"
                >
                  Edit
                </button>

                <button
                  onClick={() => handleDelete(c.customer_id)}
                  className="px-3 py-1 bg-red-600 text-white rounded"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
