import { useEffect, useState } from "react";
import { getUsers, deleteUser } from "../api/userApi";

import UserTable from "../components/users/UserTable";
import UserForm from "../components/users/UserForm";
import MainLayout from "../layouts/MainLayout";

export default function User() {
  const [users, setUsers] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);

  const loadUsers = async () => {
    try {
      const res = await getUsers();
      setUsers(res.data);
    } catch (error) {
      console.error("Error loading users:", error);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleDelete = async (id) => {
    try {
      await deleteUser(id);
      loadUsers();
    } catch (error) {
      console.error("Error deleting user:", error);
    }
  };

  return (
    <MainLayout>
      <div className="p-6">
        <div className="flex justify-between mb-4">
          <h2 className="text-2xl font-bold">Users</h2>

          <button
            onClick={() => {
              setEditingUser(null);
              setIsOpen(true);
            }}
            className="bg-blue-900 text-white px-4 py-2 rounded-xl"
          >
            Add User
          </button>
        </div>

        <UserTable
          users={users}
          onEdit={(user) => {
            setEditingUser(user);
            setIsOpen(true);
          }}
          onDelete={handleDelete}
        />

        {isOpen && (
          <UserForm
            setIsOpen={setIsOpen}
            editingUser={editingUser}
            setEditingUser={setEditingUser}
            refresh={loadUsers}
          />
        )}
      </div>
    </MainLayout>
  );
}
