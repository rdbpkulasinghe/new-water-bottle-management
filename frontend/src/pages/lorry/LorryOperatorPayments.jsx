import { useEffect, useState } from "react";
import { getMyLorryPayments } from "../../api/lorryApi";
import OperatorPaymentTable from "./OperatorPaymentTable";
import OperatorEditPayment from "./OperatorEditPayment";
import Pagination from "../../components/Pagination";
import { Search, X, CreditCard, CheckCircle, Clock } from "lucide-react";

export default function LorryOperatorPayments() {
  const [payments, setPayments] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

const user = JSON.parse(localStorage.getItem("user") || "null");
const userId = user?.id;

console.log("Operator User ID:", userId);

  const load = async () => {
    try {
      const res = await getMyLorryPayments(userId);
      setPayments(res.data);
      setCurrentPage(1);
    } catch (err) {
      console.error("Operator payment load error:", err);
    }
  };

  useEffect(() => {
    if (userId) {
      getMyLorryPayments(userId)
        .then((res) => {
          setPayments(res.data);
          setCurrentPage(1);
        })
        .catch((err) => {
          console.error("Operator payment load error:", err);
        });
    }
  }, [userId]);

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

  const totalPages = Math.ceil(filteredPayments.length / rowsPerPage);

  const currentPayments = filteredPayments.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  const total = payments.length;
  const paid = payments.filter((p) => p.payment_status === "PAID").length;
  const pending = payments.filter((p) => p.payment_status === "PENDING").length;

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">My Lorry Payments</h1>
        <p className="text-gray-500 mt-1">
          Manage payments related to your assigned lorry
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4">
          <CreditCard className="text-blue-600" />
          <div>
            <p className="text-gray-500 text-sm">Total Payments</p>
            <h2 className="text-2xl font-bold">{total}</h2>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4">
          <CheckCircle className="text-green-600" />
          <div>
            <p className="text-gray-500 text-sm">Paid</p>
            <h2 className="text-2xl font-bold text-green-600">{paid}</h2>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 flex items-center gap-4">
          <Clock className="text-yellow-600" />
          <div>
            <p className="text-gray-500 text-sm">Pending</p>
            <h2 className="text-2xl font-bold text-yellow-600">{pending}</h2>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
        <div className="flex flex-col md:flex-row gap-4">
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
              className="w-full border rounded-lg py-2.5 pl-10 pr-10 outline-none focus:ring-2 focus:ring-blue-400"
            />

            {search && (
              <button
                onClick={() => {
                  setSearch("");
                  setCurrentPage(1);
                }}
                className="absolute right-3 top-3 text-gray-400 hover:text-red-500"
              >
                <X size={18} />
              </button>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="border rounded-lg px-4 py-2.5 bg-white outline-none focus:ring-2 focus:ring-blue-400"
          >
            <option value="ALL">All Payments</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <OperatorPaymentTable payments={currentPayments} onEdit={setSelected} />
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {selected && (
        <OperatorEditPayment
          payment={selected}
          userId={userId}
          refresh={load}
          setIsOpen={() => setSelected(null)}
        />
      )}
    </div>
  );
}
