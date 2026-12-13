export default function UserTable({ users, onEdit, onDelete, isAdmin }) {
  return (
    <div className="overflow-x-auto bg-white rounded-xl shadow">
      <table className="w-full border-collapse">
        {/* HEADER */}
        <thead>
          <tr className="bg-gray-100">
            <th className="p-3 text-left">ID</th>
            <th className="p-3 text-left">Username</th>
            <th className="p-3 text-left">Email</th>
            <th className="p-3 text-left">Role</th>
            <th className="p-3 text-left">Status</th>
            <th className="p-3 text-left">Created At</th>
            <th className="p-3 text-center">Actions</th>
          </tr>
        </thead>

        {/* BODY */}
        <tbody>
          {users.map((user) => (
            <tr key={user.user_id} className="border-t">
              <td className="p-3">{user.user_id}</td>

              <td className="p-3 font-medium">{user.username}</td>

              <td className="p-3">{user.email || "-"}</td>
              <td className="p-3">
                {user.role_name === "Admin" && (
                  <span className="text-blue-600 font-semibold">Admin</span>
                )}

                {user.role_name === "Operator" && (
                  <span className="text-purple-600 font-semibold">
                    Operator
                  </span>
                )}

                {user.role_name === "Employee" && (
                  <span className="text-gray-600 font-semibold">Employee</span>
                )}
                {user.role_name === "Lorry Operator" && (
                  <span className="text-orange-600 font-semibold">
                    Lorry Operator
                  </span>
                )}
              </td>

              <td className="p-3">
                {user.is_active ? (
                  <span className="text-green-600 font-semibold">Active</span>
                ) : (
                  <span className="text-red-600 font-semibold">Inactive</span>
                )}
              </td>

              <td className="p-3 text-gray-600">
                {user.created_at
                  ? new Date(user.created_at).toLocaleString()
                  : "-"}
              </td>

              {/* ACTIONS */}
              <td className="p-3 text-center">
                {isAdmin && (
                  <>
                    <button
                      onClick={() => onEdit(user)}
                      className="bg-yellow-500 text-white px-3 py-1 rounded mr-2 hover:bg-yellow-600"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => onDelete(user.user_id)}
                      className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </>
                )}
              </td>
            </tr>
          ))}

          {/* EMPTY STATE */}
          {users.length === 0 && (
            <tr>
              <td colSpan="7" className="text-center p-4 text-gray-500">
                No users found
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
