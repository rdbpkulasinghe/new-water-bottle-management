import { useCallback, useEffect, useState } from "react";
import {
  getMyLorryDistributions,
  deleteMyLorryDistribution,
} from "../../api/lorryApi";
import PrintButton from "../../components/print/PrintButton";
import ThermalInvoice from "../../components/print/ThermalInvoice";
import "../../components/print/thermalPrint.css";
import LorryDistributionInvoicePDF from "./LorryDistributionInvoicePDF";

export default function LorryOperatorDistributions() {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const userId = user?.id;

  const [distributions, setDistributions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [printData, setPrintData] = useState(null);

  const loadDistributions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getMyLorryDistributions(userId);
      setDistributions(response.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || "Failed to load distributions");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const handlePrint = (item) => {
    setPrintData({
      invoiceNo: item.invoice_number || item.book_invoice_no || "",
      created_at: item.created_at || item.distribution_date,
      customer: item.customer_name || "",
      items: (item.items || []).map((product) => ({
        name: product.product_name || "Product",
        size: product.size || "",
        quantity: Number(product.quantity) || 0,
        unit_price: Number(product.unit_price) || 0,
      })),
      total: Number(item.grand_total) || 0,
    });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this distribution?")) {
      return;
    }

    try {
      await deleteMyLorryDistribution(id, userId);
      alert("Distribution deleted successfully");
      loadDistributions();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete distribution");
    }
  };

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const filteredDistributions = distributions.filter((item) => {
    const value = search.toLowerCase();

    return (
      String(item.invoice_number || "")
        .toLowerCase()
        .includes(value) ||
      String(item.book_invoice_no || "")
        .toLowerCase()
        .includes(value) ||
      String(item.customer_name || "")
        .toLowerCase()
        .includes(value)
    );
  });

  useEffect(() => {
    if (userId) {
      loadDistributions();
    } else {
      setError("User not found. Please login again.");
      setLoading(false);
    }
  }, [userId, loadDistributions]);

  useEffect(() => {
    if (!printData) return;

    const timer = setTimeout(() => {
      window.print();
    }, 300);

    return () => clearTimeout(timer);
  }, [printData]);

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-6">
      {/* Header */}
      <div className="mb-6 rounded-xl bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              SISILMIN Water System
            </h1>
            <h2 className="mt-3 text-xl font-bold text-gray-800">
              Distribution
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Distributions created from your assigned lorry
            </p>
          </div>

          <button
            onClick={loadDistributions}
            className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6 rounded-xl bg-white p-4 shadow-sm">
        <input
          type="text"
          placeholder="Search Invoice No, Book Invoice No or Customer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      {loading ? (
        <div className="rounded-xl bg-white p-10 text-center shadow-sm">
          Loading distributions...
        </div>
      ) : error ? (
        <div className="rounded-xl bg-white p-10 text-center text-red-600 shadow-sm">
          {error}
        </div>
      ) : filteredDistributions.length === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center text-gray-500 shadow-sm">
          No distributions found
        </div>
      ) : (
        <div className="space-y-6">
          {filteredDistributions.map((item) => (
            <div
              key={item.distribution_id}
              className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
            >
              {/* Distribution Title */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 px-5 py-4">
                <h3 className="text-xl font-bold text-gray-900">
                  Distribution #{item.distribution_id}
                </h3>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <PrintButton
                    label="Print Invoice"
                    onClick={() => handlePrint(item)}
                  />

                  <LorryDistributionInvoicePDF record={item} />

                  <button
                    type="button"
                    onClick={() =>
                      (window.location.href = `/lorry-operator/distributions/edit/${item.distribution_id}`)
                    }
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(item.distribution_id)}
                    className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
              \ {/* Distribution Information */}
              <div className="space-y-2 px-5 py-3">
                <p className="font-semibold text-gray-900">
                  Customer:{" "}
                  <span className="font-bold">{item.customer_name || "-"}</span>
                </p>

                <p className="font-semibold text-gray-900">
                  Date:{" "}
                  <span className="font-bold">
                    {formatDate(item.distribution_date)}
                  </span>
                </p>

                <p className="font-bold text-gray-900">
                  Invoice: {item.invoice_number || "-"}
                </p>

                <p className="font-bold text-gray-900">
                  Book Invoice: {item.book_invoice_no || "-"}
                </p>
              </div>
              {/* Products Table */}
              <div className="overflow-x-auto border-t border-gray-200">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead className="bg-gray-100 text-gray-700">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Product</th>
                      <th className="px-5 py-3 font-semibold">Batch No</th>
                      <th className="px-5 py-3 text-right font-semibold">
                        Qty
                      </th>
                      <th className="px-5 py-3 text-right font-semibold">
                        Unit Price
                      </th>
                      <th className="px-5 py-3 text-right font-semibold">
                        Total
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {(item.items || []).map((product, index) => (
                      <tr
                        key={`${product.product_id}-${index}`}
                        className="border-t border-gray-200 hover:bg-gray-50"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-900">
                            {product.product_name || "-"}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            Size : {product.size || "-"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          {product.batch_number || "-"}
                        </td>

                        <td className="px-5 py-4 text-right">
                          {product.quantity || 0}
                        </td>

                        <td className="px-5 py-4 text-right">
                          Rs. {Number(product.unit_price || 0).toFixed(2)}
                        </td>

                        <td className="px-5 py-4 text-right font-semibold">
                          Rs. {Number(product.total || 0).toFixed(2)}
                        </td>
                      </tr>
                    ))}

                    {(!item.items || item.items.length === 0) && (
                      <tr>
                        <td
                          colSpan="5"
                          className="px-5 py-8 text-center text-gray-500"
                        >
                          No product details available
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              {/* Grand Total */}
              <div className="flex justify-end border-t border-gray-200 bg-gray-50 px-5 py-5">
                <div className="min-w-[200px] text-right">
                  <p className="text-sm font-medium text-gray-500">
                    Grand Total
                  </p>
                  <p className="mt-1 text-xl font-bold text-gray-900">
                    Rs. {Number(item.grand_total || 0).toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {printData && <ThermalInvoice {...printData} />}
    </div>
  );
}
