import { useEffect, useState } from "react";
import MainLayout from "../layouts/MainLayout";
import DistributionForm from "../components/distribution/DistributionForm";
import DistributionTable from "../components/distribution/DistributionTable";

import { getDistributions, deleteDistribution } from "../api/distributionApi";

import { getCustomers } from "../api/customerApi";
import { getProducts } from "../api/productApi";

export default function Distribution() {
  const [records, setRecords] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const loadAll = async () => {
    const [d, c, p] = await Promise.all([
      getDistributions(),
      getCustomers(),
      getProducts(),
    ]);

    setRecords(d.data || []);
    setCustomers(c.data || []);
    setProducts(p.data || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleDelete = async (id) => {
    await deleteDistribution(id);
    loadAll();
  };

  return (
    <MainLayout>
      <div className="flex justify-between mb-5">
        <h1 className="text-xl font-bold">Distribution</h1>

        <button
          onClick={() => {
            setEditing(null);
            setIsOpen(true);
          }}
          className="bg-blue-900 text-white px-4 py-2 rounded"
        >
          + Add Distribution
        </button>
      </div>

      <DistributionTable
        records={records}
        handleDelete={handleDelete}
        setEditing={setEditing}
        setIsOpen={setIsOpen}
      />

      {isOpen && (
        <DistributionForm
          setIsOpen={setIsOpen}
          setRecords={setRecords}
          customers={customers}
          products={products}
          editing={editing}
          setEditing={setEditing}
          reload={loadAll}
        />
      )}
    </MainLayout>
  );
}
