export default function NormalForm({
  formData,
  errors,
  products,
  handleProductChange,
  handleChange,
}) {
  return (
    <div className="flex gap-3">
      {/* PRODUCT */}

      <div className="flex-1">
        <select
          value={formData.product_id}
          onChange={handleProductChange}
          className="w-full border p-2 rounded"
        >
          <option value="">Select Product</option>

          {products.map((p) => (
            <option key={p.product_id} value={p.product_id}>
              {p.product_name} - {p.size}
            </option>
          ))}
        </select>

        {errors.product_id && (
          <p className="text-red-600 text-sm">{errors.product_id}</p>
        )}
      </div>

      {/* TARGET QUANTITY */}

      <div className="w-40">
        <input
          type="number"
          name="target_quantity"
          placeholder="Target Qty"
          value={formData.target_quantity}
          onChange={handleChange}
          className="w-full border p-2 rounded"
        />

        {errors.target_quantity && (
          <p className="text-red-600 text-sm">{errors.target_quantity}</p>
        )}
      </div>
    </div>
  );
}
