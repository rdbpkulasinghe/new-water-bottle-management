import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import logo from "../../assets/logo.jpg";


export default function LorryDistributionInvoicePDF({ record }) {
  const handleDownload = () => {
    const doc = new jsPDF();

    const invoiceNo =
      record.invoice_number || record.book_invoice_no || "PENDING";

    // Company Logo
    doc.addImage(logo, "JPEG", 14, 10, 30, 30);

    // Company Details
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Sisilmin Water Suppliers", 105, 18, {
      align: "center",
    });

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Water Distribution Invoice", 105, 25, {
      align: "center",
    });

    // Invoice Title
    doc.setFontSize(15);
    doc.setFont("helvetica", "bold");
    doc.text("LORRY OPERATOR DISTRIBUTION INVOICE", 105, 48, {
      align: "center",
    });

    // Invoice Details
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");

    doc.text(`Invoice No: ${invoiceNo}`, 14, 60);
    doc.text(`Book Invoice No: ${record.book_invoice_no || "-"}`, 14, 67);
    doc.text(`Customer: ${record.customer_name || "-"}`, 14, 74);
    doc.text(
      `Date: ${
        record.distribution_date
          ? new Date(record.distribution_date).toLocaleDateString("en-GB")
          : "-"
      }`,
      14,
      81
    );

    // Products Table
    const rows = (record.items || []).map((item) => [
      `${item.product_name || "Product"} (${item.size || "-"})`,
      item.batch_number || "-",
      Number(item.quantity) || 0,
      Number(item.unit_price || 0).toFixed(2),
      Number(
        item.total || Number(item.quantity || 0) * Number(item.unit_price || 0)
      ).toFixed(2),
    ]);

    autoTable(doc, {
      startY: 90,
      head: [["Product", "Batch No", "Qty", "Unit Price", "Total"]],
      body: rows,
      theme: "grid",
      styles: {
        fontSize: 9,
        cellPadding: 3,
      },
      headStyles: {
        fillColor: [41, 128, 185],
      },
    });

    const finalY = doc.lastAutoTable.finalY + 12;

    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text(
      `Grand Total: Rs. ${Number(record.grand_total || 0).toFixed(2)}`,
      195,
      finalY,
      { align: "right" }
    );

    doc.save(`${invoiceNo}.pdf`);
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
    >
      Download Invoice
    </button>
  );
}