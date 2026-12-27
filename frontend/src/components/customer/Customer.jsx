import { useEffect, useState } from "react";

import CustomerForm from "./CustomerForm";
import CustomerTable from "./CustomerTable";

import Pagination from "../Pagination";

import { getCustomers, deleteCustomer } from "../../api/customerApi";

export default function Customer() {
  const [customers, setCustomers] = useState([]);

  const [isOpen, setIsOpen] = useState(false);

  const [editingCustomer, setEditingCustomer] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  useEffect(() => {
    loadCustomers();
  }, []);

  const loadCustomers = async () => {
    try {
      const res = await getCustomers();

      setCustomers(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this customer?")) return;

    try {
      await deleteCustomer(id);

      setCustomers((prev) => prev.filter((c) => c.customer_id !== id));
    } catch (err) {
      console.log(err);
    }
  };

  const totalPages = Math.ceil(customers.length / rowsPerPage);

  const currentCustomers = customers.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  return (
    <div className="pt-6">
      <div className="flex justify-between items-center mb-5">
        <h1 className="text-3xl font-bold">Customers</h1>

        <button
          onClick={() => {
            setEditingCustomer(null);

            setIsOpen(true);
          }}
          className="
          bg-blue-900
          hover:bg-blue-800
          text-white
          px-4 py-2
          rounded-lg
          "
        >
          + Add Customer
        </button>
      </div>

      <CustomerTable
        customers={currentCustomers}
        handleDelete={handleDelete}
        setEditingCustomer={setEditingCustomer}
        setIsOpen={setIsOpen}
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {isOpen && (
        <CustomerForm
          setIsOpen={setIsOpen}
          setCustomers={setCustomers}
          editingCustomer={editingCustomer}
          setEditingCustomer={setEditingCustomer}
          refresh={loadCustomers}
        />
      )}
    </div>
  );
}
