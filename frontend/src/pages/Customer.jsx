import { useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";
import CustomerForm from "../components/customer/CustomerForm";
import CustomerTable from "../components/customer/CustomerTable";

import { getCustomers, deleteCustomer } from "../api/customerApi";

export default function Customer() {
  const [customers, setCustomers] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);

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

  return (
    <MainLayout>
      <div className="flex justify-between items-center mb-5">
        <h1 className="text-2xl font-bold">Customers</h1>

        <button
          onClick={() => {
            setEditingCustomer(null);
            setIsOpen(true);
          }}
          className="bg-blue-900 hover:bg-blue-800 text-white px-4 py-2 rounded-lg"
        >
          + Add Customer
        </button>
      </div>

      <CustomerTable
        customers={customers}
        handleDelete={handleDelete}
        setEditingCustomer={setEditingCustomer}
        setIsOpen={setIsOpen}
      />

      {isOpen && (
        <CustomerForm
          setIsOpen={setIsOpen}
          setCustomers={setCustomers}
          editingCustomer={editingCustomer}
          setEditingCustomer={setEditingCustomer}
        />
      )}
    </MainLayout>
  );
}
