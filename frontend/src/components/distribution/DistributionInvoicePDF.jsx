import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import logo from "../../assets/logo.jpg";

export default function DistributionInvoicePDF({ record }) {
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
    if (
      item.filling_id !== null &&
      item.filling_id !== undefined &&
      item.filling_id !== ""
    ) {
      return " (F)";
    }

    // CUSTOMER
    if (
      item.owner_type === "CUSTOMER" ||
      (item.customer_id !== null &&
        item.customer_id !== undefined &&
        item.customer_id !== "")
    ) {
      return " (C)";
    }

    // COMPANY
    return "";
  };

  const downloadPDF = () => {
    const invoiceNo = record.invoice_number || "PENDING";

    const doc = new jsPDF("p", "mm", "a4");

    // =========================
    // COMPANY HEADER
    // =========================

    doc.addImage(logo, "PNG", 14, 10, 38, 22);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);

    doc.text("Sisilmin Water Suppliers (PVT) Ltd.", 58, 18);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    doc.text("Kaldera Estate, Hunuwila, Daraluwa", 58, 25);

    doc.text("Tel No : 0377105770 / 0760135770", 58, 31);

    doc.text("Email : sisilminwaters@gmail.com", 58, 37);

    doc.text("BR No : PV00274898", 58, 43);

    doc.line(14, 50, 196, 50);

    // =========================
    // INVOICE TITLE
    // =========================

    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);

    doc.text("WATER DISTRIBUTION INVOICE", 14, 62);

    // =========================
    // CUSTOMER DETAILS
    // =========================

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    doc.text(`Book Invoice No : ${record.book_invoice_no || "-"}`, 14, 74);

    doc.text(`Invoice No : ${invoiceNo}`, 14, 81);

    doc.text(`Customer : ${record.customer_name}`, 14, 88);

    doc.text(`Date : ${formatDate(record.distribution_date)}`, 14, 95);

    // =========================
    // ITEMS TABLE
    // =========================

    // =========================
    // ITEMS TABLE
    // =========================
    console.log("DISTRIBUTION ITEMS:", JSON.stringify(record.items, null, 2));
    const groupedItems = Object.values(
      (record.items || []).reduce((acc, item) => {
        // Same Product + Size = One Row
        const key = `${item.product_id}_${item.size}`;

        if (!acc[key]) {
          acc[key] = {
            ...item,
            quantity: 0,
            batches: [],
          };
        }

        // Add quantity
        acc[key].quantity += Number(item.quantity || 0);

        // Get batch numbers from allocations
        const allocations = Array.isArray(item.allocations)
          ? item.allocations
          : [];

        const batchNumbers = allocations.length
          ? allocations.map((a) => a.batch_number)
          : [item.batch_number];

        batchNumbers.forEach((batch) => {
          const batchNo = String(batch || "").trim();

          if (batchNo && !acc[key].batches.includes(batchNo)) {
            acc[key].batches.push(batchNo);
          }
        });

        return acc;
      }, {}),
    );

    // Create PDF rows
    const rows = groupedItems.map((item) => [
      `${item.product_name} (${item.size})${getOwnerTag(item)}`,
      item.quantity,
      Number(item.unit_price).toFixed(2),
      (item.quantity * Number(item.unit_price)).toFixed(2),
    ]);

    autoTable(doc, {
      startY: 105,

      head: [["Product", "Qty", "Unit Price", "Total"]],

      body: rows,

      theme: "grid",

      headStyles: {
        fillColor: [22, 110, 180],
      },

      styles: {
        fontSize: 10,
      },
    });

    // =========================
    // TOTAL
    // =========================

    const finalY = doc.lastAutoTable.finalY + 10;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);

    doc.text(
      `Grand Total : Rs. ${Number(record.total).toFixed(2)}`,
      130,
      finalY,
    );

    // =========================
    // FOOTER SIGNATURE
    // =========================

    const footerY = 260;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    doc.text(
      "Thank you for choosing Sisilmin Water Suppliers.",
      14,
      footerY - 15,
    );

    doc.line(140, footerY, 190, footerY);

    doc.text("Authorized Signature", 150, footerY + 15);

    doc.save(`${invoiceNo}.pdf`);
  };

  return (
    <button
      onClick={downloadPDF}
      className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded"
    >
      Download Invoice
    </button>
  );
}
