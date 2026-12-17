import React from "react";

const ThermalInvoice = ({
  invoiceNo,
  created_at,
  customer,
  items = [],
  total = 0,
}) => {
  const formatMoney = (value) =>
    Number(value || 0).toLocaleString("en-LK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div className="thermal-invoice">
      {/* HEADER */}
      <div className="invoice-header">
        <h2>JOJO WATER (PVT) LTD</h2>
        <p className="invoice-title">075 1 300 300</p>
      </div>

      <hr />

      {/* INVOICE DETAILS */}
      <div className="invoice-details">
        <div className="invoice-detail-row">
          <span>Invoice No</span>
          <strong>{invoiceNo || "-"}</strong>
        </div>

        <div className="invoice-detail-row">
          <span>Date & Time</span>
          <strong>
            {created_at
              ? new Date(created_at).toLocaleString("en-GB", {
                  timeZone: "Asia/Colombo",
                  year: "numeric",
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                  hour12: true,
                })
              : "-"}
          </strong>
        </div>

        <div className="invoice-detail-row">
          <span>Customer</span>
          <strong>{customer || "-"}</strong>
        </div>
      </div>

      <hr />

      {/* ITEMS TABLE */}
      <table className="thermal-items-table">
        <thead>
          <tr>
            <th className="item-column">Item</th>
            <th className="qty-column">Qty</th>
            <th className="price-column">Price</th>
            <th className="total-column">Total</th>
          </tr>
        </thead>

        <tbody>
          {items.length > 0 ? (
            items.map((item, index) => {
              const quantity = Number(item.quantity || 0);
              const price = Number(item.unit_price || 0);
              const lineTotal = quantity * price;

              return (
                <tr key={index}>
                  <td className="item-column">
                    <strong>{item.name || "-"}</strong>
                    {item.size && <small>{item.size}</small>}
                  </td>

                  <td className="qty-column">{quantity}</td>

                  <td className="price-column">{formatMoney(price)}</td>

                  <td className="total-column">{formatMoney(lineTotal)}</td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan="4" className="empty-items">
                No items available
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <hr />

      {/* GRAND TOTAL */}
      <div className="invoice-grand-total">
        <span>GRAND TOTAL</span>
        <strong>Rs. {formatMoney(total)}</strong>
      </div>

      <hr />

      {/* FOOTER */}
      <div className="invoice-footer">
        <p>Thank you for choosing us</p>
      </div>
    </div>
  );
};

export default ThermalInvoice;
