import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function DistributionTable({
  records,
  handleDelete,
  setEditing,
  setIsOpen,
}) {
  // =========================
  // DOWNLOAD PDF
  // =========================
  const handleDownload = (record) => {
    const invoiceNo = record.invoice_number || "PENDING";

    const doc = new jsPDF();

    // ================= HEADER =================
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("Water PVT LTD", 14, 18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.text("Water Distribution Invoice", 14, 26);

    doc.setDrawColor(180);
    doc.line(14, 30, 196, 30);

    // ================= CUSTOMER DETAILS =================
    doc.setFontSize(10);

    doc.text(`Invoice No : ${invoiceNo}`, 14, 40);
    doc.text(`Customer   : ${record.customer_name}`, 14, 46);
    doc.text(`Date       : ${record.distribution_date}`, 14, 52);

    // ================= TABLE =================
    const rows = record.items.map((item) => [
      `${item.product_name} (${item.size})`,
      item.quantity,
      Number(item.unit_price).toFixed(2),
      (item.quantity * item.unit_price).toFixed(2),
    ]);

    autoTable(doc, {
      startY: 60,
      head: [["Product", "Qty", "Unit Price", "Total"]],
      body: rows,
      theme: "grid",
      headStyles: {
        fillColor: [41, 128, 185],
      },
      styles: {
        fontSize: 10,
      },
    });

    // ================= GRAND TOTAL =================
    const finalY = doc.lastAutoTable.finalY + 10;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.text(`Grand Total : Rs. ${record.total.toFixed(2)}`, 14, finalY);

    // ================= FOOTER =================
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text("Thank you for choosing Water PVT LTD.", 14, finalY + 12);

    doc.save(`${invoiceNo}.pdf`);
  };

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

              <p className="text-gray-600">Date : {r.distribution_date}</p>

              <p className="text-sm text-blue-700 font-medium">
                Invoice : {r.invoice_number || "PENDING"}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => handleDownload(r)}
                className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded"
              >
                Download Invoice
              </button>

              <button
                onClick={() => {
                  setEditing(r);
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
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="border p-2 text-left">Product</th>
                <th className="border p-2 text-center">Qty</th>
                <th className="border p-2 text-center">Unit Price</th>
                <th className="border p-2 text-center">Total</th>
              </tr>
            </thead>

            <tbody>
              {r.items.map((item, index) => (
                <tr key={index}>
                  <td className="border p-2">
                    <div className="font-medium">{item.product_name}</div>

                    <div className="text-xs text-gray-500">
                      Size : {item.size}
                    </div>
                  </td>

                  <td className="border text-center">{item.quantity}</td>

                  <td className="border text-center">
                    Rs. {Number(item.unit_price).toFixed(2)}
                  </td>

                  <td className="border text-center font-medium">
                    Rs. {(item.quantity * item.unit_price).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* GRAND TOTAL */}
          <div className="flex justify-end p-4 border-t">
            <div className="text-lg font-bold">
              Grand Total : Rs. {r.total.toFixed(2)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
