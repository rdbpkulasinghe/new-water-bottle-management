import { useEffect, useState } from "react";
import { getUsers, deleteUser } from "../api/userApi";

import UserTable from "../components/users/UserTable";
import UserForm from "../components/users/UserForm";
import MainLayout from "../layouts/MainLayout";
import Pagination from "../components/Pagination";

export default function User() {
  const [users, setUsers] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  // LOAD USERS
  const loadUsers = async () => {
    try {
      const res = await getUsers();
      setUsers(res.data);
    } catch (error) {
      console.error("Error loading users:", error);
    }
  };

  const totalPages = Math.ceil(users.length / rowsPerPage);

  const currentUser = users.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  useEffect(() => {
    loadUsers();
  }, []);

  // DELETE USER
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this user?",
    );

    if (!confirmDelete) return;

    try {
      await deleteUser(id);
      loadUsers();
    } catch (error) {
      console.error("Error deleting user:", error);
    }
  };

  // EDIT USER
  const handleEdit = (user) => {
    setEditingUser(user);
    setIsOpen(true);
  };

  // ADD USER BUTTON
  const handleAdd = () => {
    setEditingUser(null);
    setIsOpen(true);
  };

  return (
    <MainLayout>
      <div className="p-6">
        <div className="flex justify-between mb-4">
          <h2 className="text-2xl font-bold">Users</h2>

          <button
            onClick={handleAdd}
            className="bg-blue-900 text-white px-4 py-2 rounded-xl"
          >
            Add User
          </button>
        </div>

        <UserTable
          users={currentUser}
          onEdit={handleEdit}
          onDelete={handleDelete}
        />

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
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
