export default function FillingForm({
  fillings,
  selectedFilling,
  errors,
  handleFillingChange,
}) {
  return (
    <div className="border rounded-lg p-4 bg-gray-50 space-y-3">
      <h3 className="font-bold text-lg">Filling</h3>

      {/* FILLING SELECT */}

      <select
        value={selectedFilling?.filling_id || ""}
        onChange={handleFillingChange}
        className="w-full border p-2 rounded"
      >
        <option value="">Select Filling Record</option>

        {fillings
          .filter((f) => f.status?.toUpperCase() === "PENDING")
          .map((f) => (
            <option key={f.filling_id} value={f.filling_id}>
              #{f.filling_id} - {f.customer_name || "Customer"} -{" "}
              {f.size || "Product"} - {f.quantity}
            </option>
          ))}
      </select>

      {/* ERROR */}

      {errors.filling_id && (
        <p className="text-red-600 text-sm">{errors.filling_id}</p>
      )}

      {/* SELECTED FILLING DETAILS */}

      {selectedFilling && (
        <div className="grid grid-cols-3 gap-3">
          {/* CUSTOMER */}

          <div className="bg-white border rounded p-3">
            <p className="text-xs text-gray-500">Customer</p>

            <p className="font-semibold">
              {selectedFilling.customer_name || "-"}
            </p>
          </div>

          {/* PRODUCT */}

          <div className="bg-white border rounded p-3">
            <p className="text-xs text-gray-500">Product</p>

            <p className="font-semibold">
              {selectedFilling.product_name || "-"}{" "}
              {selectedFilling.size && `- ${selectedFilling.size}`}
            </p>
          </div>

          {/* QUANTITY */}

          <div className="bg-white border rounded p-3">
            <p className="text-xs text-gray-500">Quantity</p>

            <p className="font-semibold">{selectedFilling.quantity}</p>
          </div>
        </div>
      )}
    </div>
  );
}
