import DistributionInvoicePDF from "./DistributionInvoicePDF";
import PrintButton from "../../components/print/PrintButton";
import ThermalInvoice from "../../components/print/ThermalInvoice";
import "../../components/print/thermalPrint.css";
import { useState, useEffect } from "react";

export default function DistributionTable({
  records,
  handleDelete,
  setEditing,
  setIsOpen,
}) {
  const formatDate = (date) => {
    const d = new Date(date);

    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getOwnerTag = (item) => {
    // FILLING
    if (item.filling_id != null) {
      return <span className="ml-1 text-blue-600 font-semibold">(F)</span>;
    }

    // CUSTOMER
    if (item.owner_type === "CUSTOMER" || item.customer_id != null) {
      return <span className="ml-1 text-blue-600 font-semibold">(C)</span>;
    }

    // COMPANY
    return null;
  };

  const [printData, setPrintData] = useState(null);

  // PRINT SAVED DISTRIBUTION
  const handlePrint = (r) => {
    setPrintData({
      invoiceNo: r.invoice_number || r.book_invoice_no || "",
      created_at: r.created_at,
      customer: r.customer_name || "",

      payment_method: r.payment_method,

      items: r.items.map((item) => ({
        name: item.product_name || "Product",
        size: item.size || "",
        quantity: Number(item.quantity) || 0,
        unit_price: Number(item.unit_price) || 0,
      })),

      total: Number(r.total) || 0,
    });
  };

  // PRINT AFTER DATA LOADS
  useEffect(() => {
    if (!printData) return;

    const timer = setTimeout(() => {
      window.print();
    }, 300);

    return () => clearTimeout(timer);
  }, [printData]);

  return (
    <div className="space-y-6">
      {records.map((r) => (
        <div
          key={r.distribution_id}
          className="bg-white rounded-lg shadow border"
        >
          {/* HEADER */}
          <div className="flex justify-between items-center p-4 border-b">
            <div>
              <h2 className="text-lg font-bold">
                Distribution #{r.distribution_id}
              </h2>

              <p className="text-gray-600">Customer : {r.customer_name}</p>

              <p className="text-gray-600">
                Date : {formatDate(r.distribution_date)}
              </p>

              <p className="text-sm text-blue-700 font-medium">
                Invoice : {r.invoice_number || "PENDING"}
              </p>

              <p className="text-sm text-blue-700 font-medium">
                Book Invoice : {r.book_invoice_no || "-"}
              </p>
              <p className="text-sm text-black font-medium">
                {r.payment_method}
              </p>
            </div>

            <div className="flex gap-2">
              {/* PRINT BUTTON */}

              <PrintButton
                label="Print Invoice"
                onClick={() => handlePrint(r)}
              />

              <DistributionInvoicePDF record={r} />

              <button
                onClick={() => {
                  setEditing({
                    distribution_id: r.distribution_id,
                    customer_id: r.customer_id,
                    distribution_date: r.distribution_date,
                    book_invoice_no: r.book_invoice_no,
                    remarks: r.remarks,

                    items: r.items.map((item) => ({
                      ...item,
                      product_id: item.product_id,
                      customer_id: item.customer_id || null,
                      owner_type: item.owner_type,
                      filling_id: item.filling_id || null,
                      quantity: item.quantity,
                      unit_price: item.unit_price,
                      allocations: item.allocations || [],
                      batch_number:
                        item.allocations?.[0]?.batch_number ||
                        item.batch_number ||
                        "",
                    })),
                  });

                  setIsOpen(true);
                }}
                className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-2 rounded"
              >
                Edit
              </button>

              <button
                onClick={() => handleDelete(r.distribution_id)}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded"
              >
                Delete
              </button>
            </div>
          </div>

          {/* ITEMS TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-100">
                <tr>
                  <th className="border p-2 text-left">Product</th>
                  <th className="border p-2 text-left">Batch No</th>

                  <th className="border p-2 text-center">Qty</th>

                  <th className="border p-2 text-center">Unit Price</th>

                  <th className="border p-2 text-center">Total</th>
                </tr>
              </thead>

              <tbody>
                {r.items.map((item, index) => (
                  <tr key={index}>
                    <td className="border p-2">
                      <div className="font-medium">
                        {item.product_name}
                        {getOwnerTag(item)}
                      </div>

                      <div className="text-xs text-gray-500">
                        Size : {item.size}
                      </div>
                    </td>

                    <td className="border text-center">
                      {[
                        ...new Set(
                          (item.allocations || [])
                            .map((a) => String(a.batch_number || "").trim())
                            .filter(Boolean),
                        ),
                      ].join(", ") ||
                        item.batch_number ||
                        "-"}
                    </td>

                    <td className="border text-center">{item.quantity}</td>

                    <td className="border text-center">
                      Rs. {Number(item.unit_price).toFixed(2)}
                    </td>

                    <td className="border text-center font-medium">
                      Rs.{" "}
                      {(
                        Number(item.quantity) * Number(item.unit_price)
                      ).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* GRAND TOTAL */}
          <div className="flex justify-end p-4 border-t">
            <div className="text-lg font-bold">
              Grand Total : Rs. {Number(r.total).toFixed(2)}
            </div>
          </div>
        </div>
      ))}
      {/* THERMAL INVOICE - OUTSIDE MAP */}
      {printData && <ThermalInvoice {...printData} />}
    </div>
  );
}
