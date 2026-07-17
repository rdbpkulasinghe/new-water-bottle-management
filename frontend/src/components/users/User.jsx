import { useEffect, useState } from "react";

import { getUsers, deleteUser } from "../../api/userApi";

import UserTable from "./UserTable";
import UserForm from "./UserForm";

import Pagination from "../Pagination";

export default function User() {
  const [users, setUsers] = useState([]);

  const user = JSON.parse(localStorage.getItem("user"));

  const isAdmin = user?.role_id === 1;

  const [isOpen, setIsOpen] = useState(false);

  const [editingUser, setEditingUser] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  const loadUsers = async () => {
    try {
      const res = await getUsers();

      setUsers(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this user?",
    );

    if (!confirmDelete) return;

    try {
      await deleteUser(id);

      loadUsers();
    } catch (error) {
      console.log(error);
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);

    setIsOpen(true);
  };

  const handleAdd = () => {
    setEditingUser(null);

    setIsOpen(true);
  };

  const totalPages = Math.ceil(users.length / rowsPerPage);

  const currentUsers = users.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  return (
    <div className="p-6">
      <div className="flex justify-between mb-4">
        <h2 className="text-2xl font-bold">Users</h2>

        {isAdmin && (
          <button
            onClick={handleAdd}
            className="bg-blue-900 text-white px-4 py-2 rounded-xl"
          >
            Add User
          </button>
        )}
      </div>
      <UserTable
        users={currentUsers}
        onEdit={handleEdit}
        onDelete={handleDelete}
        isAdmin={isAdmin}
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
  );
}
