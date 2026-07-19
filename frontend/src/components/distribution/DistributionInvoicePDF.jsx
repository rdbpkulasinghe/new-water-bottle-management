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
  const downloadPDF = () => {
    const invoiceNo = record.invoice_number || "PENDING";

    const doc = new jsPDF("p", "mm", "a4");

    // =========================
    // COMPANY HEADER
    // =========================

    // Logo (499x283 ratio)
    doc.addImage(logo, "PNG", 14, 10, 38, 22);

    // Company Name
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);

    doc.text("Sisilmin Water Suppliers (PVT) Ltd.", 58, 18);

    // Address
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);

    doc.text("Kaldera Estate, Hunuwila, Daraluwa", 58, 25);

    doc.text("Tel No : 0377105770 / 0760135770", 58, 31);

    doc.text("Email : sisilminwaters@gmail.com", 58, 37);

    doc.text("BR No : PV00274898", 58, 43);

    // Line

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

    const rows = record.items.map((item) => [
      `${item.product_name} (${item.size})`,
      item.quantity,
      Number(item.unit_price).toFixed(2),
      (item.quantity * item.unit_price).toFixed(2),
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
