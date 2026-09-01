import { useEffect, useState } from "react";

import { getPayments, exportMonthlyPayments } from "../../api/paymentApi";

import PaymentTable from "./PaymentTable";

import AddPayment from "./AddPayment";

import Pagination from "../Pagination";

import { Search, X, CreditCard, CheckCircle, Clock } from "lucide-react";

export default function Payment() {
  const [payments, setPayments] = useState([]);

  const [selected, setSelected] = useState(null);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("ALL");

  const [currentPage, setCurrentPage] = useState(1);
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );

  const rowsPerPage = 10;

  const handleExport = async () => {
    try {
      if (!selectedMonth) {
        alert("Please select a month");
        return;
      }

      const response = await exportMonthlyPayments(selectedMonth);

      const blob = new Blob([response.data], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = `Payments_${selectedMonth}.xlsx`;

      document.body.appendChild(link);

      link.click();

      document.body.removeChild(link);

      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Payment export error:", err);
      alert("Failed to export payment report");
    }
  };

  const load = async () => {
    try {
      const res = await getPayments();

      setPayments(res.data);

      setCurrentPage(1);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // =====================
  // FILTER
  // =====================

  const filteredPayments = payments.filter((p) => {
    const text = search.toLowerCase();

    const matchSearch =
      p.customer_name?.toLowerCase().includes(text) ||
      p.invoice_number?.toLowerCase().includes(text) ||
      p.book_invoice_no?.toLowerCase().includes(text) ||
      p.cheque_no?.toLowerCase().includes(text);

    const matchStatus =
      statusFilter === "ALL" || p.payment_status === statusFilter;

    return matchSearch && matchStatus;
  });

  // =====================
  // PAGINATION
  // =====================

  const totalPages = Math.ceil(filteredPayments.length / rowsPerPage);

  const currentPayments = filteredPayments.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  // =====================
  // SUMMARY
  // =====================

  const total = payments.length;

  const paid = payments.filter((p) => p.payment_status === "PAID").length;

  const pending = payments.filter((p) => p.payment_status === "PENDING").length;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      {/* HEADER */}

      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Payments</h1>

        <p className="text-gray-500 mt-1">Manage customer payments</p>

        <div className="flex gap-3 mt-4">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="border px-3 py-2 rounded-lg"
          />

          <button
            onClick={handleExport}
            className="bg-green-600 text-white px-4 py-2 rounded"
          >
            Export Excel
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4">
          <div className="bg-blue-100 p-3 rounded-full">
            <CreditCard className="text-blue-600" />
          </div>

          <div>
            <p className="text-gray-500 text-sm">Total Payments</p>

            <h2 className="text-2xl font-bold">{total}</h2>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4">
          <div className="bg-green-100 p-3 rounded-full">
            <CheckCircle className="text-green-600" />
          </div>

          <div>
            <p className="text-gray-500 text-sm">Paid</p>

            <h2 className="text-2xl font-bold text-green-600">{paid}</h2>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4">
          <div className="bg-yellow-100 p-3 rounded-full">
            <Clock className="text-yellow-600" />
          </div>

          <div>
            <p className="text-gray-500 text-sm">Pending</p>

            <h2 className="text-2xl font-bold text-yellow-600">{pending}</h2>
          </div>
        </div>
      </div>

      {/* SEARCH + FILTER */}

      <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          {/* SEARCH */}

          <div className="relative flex-1">
            <Search size={20} className="absolute left-3 top-3 text-gray-400" />

            <input
              type="text"
              placeholder="Search invoice, customer, cheque..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);

                setCurrentPage(1);
              }}
              className="
              w-full
              border
              rounded-lg
              py-2.5
              pl-10
              pr-10
              focus:ring-2
              focus:ring-blue-400
              outline-none
              "
            />

            {search && (
              <button
                onClick={() => {
                  setSearch("");

                  setCurrentPage(1);
                }}
                className="
              absolute
              right-3
              top-3
              text-gray-400
              hover:text-red-500
              "
              >
                <X size={18} />
              </button>
            )}
          </div>

          {/* FILTER */}

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);

              setCurrentPage(1);
            }}
            className="
            border
            rounded-lg
            px-4
            py-2.5
            bg-white
            focus:ring-2
            focus:ring-blue-400
            outline-none
            "
          >
            <option value="ALL">All Payments</option>

            <option value="PAID">Paid</option>

            <option value="PENDING">Pending</option>
          </select>
        </div>
      </div>

      {/* TABLE */}

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <PaymentTable payments={currentPayments} onEdit={setSelected} />
      </div>

      {/* PAGINATION */}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {/* MODAL */}

      {selected && (
        <AddPayment
          payment={selected}
          refresh={load}
          setIsOpen={() => setSelected(null)}
        />
      )}
    </div>
  );
}
