import { useEffect, useState } from "react";

import DistributionForm from "./DistributionForm";
import DistributionTable from "./DistributionTable";

import {
  getDistributions,
  deleteDistribution,
  exportDistributionReport,
  updateDistribution,
} from "../../api/distributionApi";

import { getCustomers } from "../../api/customerApi";
import { getProducts } from "../../api/productApi";
import Pagination from "../../components/Pagination";

export default function Distribution() {
  const [records, setRecords] = useState([]);

  const [customers, setCustomers] = useState([]);

  const [products, setProducts] = useState([]);

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );
  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;
  const totalPages = Math.ceil(products.length / rowsPerPage);

  //const currentProducts = products.slice(
  // (currentPage - 1) * rowsPerPage,
  //  currentPage * rowsPerPage,
  // );

  const [isOpen, setIsOpen] = useState(false);

  const [editing, setEditing] = useState(null);

  const loadAll = async () => {
    try {
      const [d, c, p] = await Promise.all([
        getDistributions(),

        getCustomers(),

        getProducts(),
      ]);

      setRecords(d.data || []);

      setCustomers(c.data || []);

      setProducts(p.data || []);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleDelete = async (id) => {
    try {
      await deleteDistribution(id);

      loadAll();
    } catch (err) {
      console.log(err);
    }
  };

  return (
    <div>
      <div
        className="
      flex
      justify-between
      items-center
      mb-5
      "
      >
        <h1 className="text-xl font-bold">Distribution</h1>

        <div className="flex gap-3">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="border p-2 rounded"
          />

          <button
            onClick={() => exportDistributionReport(selectedMonth)}
            className="
            bg-green-600
            text-white
            px-4 py-2
            rounded
            "
          >
            Export Excel
          </button>

          <button
            onClick={() => {
              setEditing(null);

              setIsOpen(true);
            }}
            className="
            bg-blue-900
            text-white
            px-4 py-2
            rounded
            "
          >
            + Add Distribution
          </button>
        </div>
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
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
