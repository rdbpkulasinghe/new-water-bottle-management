import { useState } from "react";
import Select from "react-select";

export default function RawInForm({ materials, onSubmit }) {
  const [materialOwner, setMaterialOwner] = useState("COMPANY");
  const [selectedMaterials, setSelectedMaterials] = useState([]);
  const [inDate, setInDate] = useState("");
  const [invoiceNo, setInvoiceNo] = useState("");
  const [error, setError] = useState("");

  const filteredMaterials = materials.filter((m) => {
    if (materialOwner === "COMPANY") {
      return m.customer_id === null;
    }

    return m.customer_id !== null;
  });

  const options = filteredMaterials.map((m) => ({
    value: m.material_id,
    label: `${m.material_name}${
      m.customer_name ? ` | ${m.customer_name}` : ""
    } | ${m.supplier_name}`,
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!selectedMaterials.length) {
      setError("Please select at least one material");
      return;
    }

    if (!inDate || !invoiceNo.trim()) {
      setError("Please fill all required fields");
      return;
    }

    for (const item of selectedMaterials) {
      if (!item.quantity || Number(item.quantity) <= 0) {
        setError("Enter valid quantity for all materials");
        return;
      }

      if (!item.unit_price || Number(item.unit_price) <= 0) {
        setError("Enter valid unit price for all materials");
        return;
      }
    }

    const payload = {
      in_date: inDate,
      invoice_no: invoiceNo,
      items: selectedMaterials.map((item) => ({
        material_id: item.material_id,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
      })),
    };

    try {
      await onSubmit(payload);

      setSelectedMaterials([]);
      setInDate("");
      setInvoiceNo("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save records");
    }
  };

  const updateMaterial = (materialId, field, value) => {
    setSelectedMaterials((prev) =>
      prev.map((item) =>
        item.material_id === materialId ? { ...item, [field]: value } : item,
      ),
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-5 rounded-xl shadow mb-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <select
          value={materialOwner}
          onChange={(e) => {
            setMaterialOwner(e.target.value);
            setSelectedMaterials([]);
          }}
          className="border p-3 rounded w-full"
        >
          <option value="COMPANY">Company Material</option>
          <option value="CUSTOMER">Customer Material</option>
        </select>

        <input
          type="date"
          value={inDate}
          onChange={(e) => setInDate(e.target.value)}
          className="border p-3 rounded w-full"
        />

        <div className="md:col-span-2">
          <Select
            isMulti
            options={options}
            value={options.filter((option) =>
              selectedMaterials.some(
                (item) => item.material_id === option.value,
              ),
            )}
            onChange={(selected) => {
              setSelectedMaterials(
                (selected || []).map((option) => {
                  const existing = selectedMaterials.find(
                    (item) => item.material_id === option.value,
                  );

                  return (
                    existing || {
                      material_id: option.value,
                      quantity: "",
                      unit_price: "",
                    }
                  );
                }),
              );
            }}
            placeholder="Search and select materials..."
            className="text-sm"
          />
        </div>

        <input
          type="text"
          placeholder="Invoice No"
          value={invoiceNo}
          onChange={(e) => setInvoiceNo(e.target.value)}
          className="border p-3 rounded w-full"
        />
      </div>

      {selectedMaterials.length > 0 && (
        <div className="mt-5 overflow-x-auto">
          <h3 className="font-semibold mb-3">Selected Materials</h3>

          <table className="w-full">
            <thead>
              <tr className="bg-gray-100">
                <th className="p-3 text-left">Material</th>
                <th className="p-3 text-left">Quantity</th>
                <th className="p-3 text-left">Unit Price</th>
                <th className="p-3 text-left">Total</th>
                <th className="p-3"></th>
              </tr>
            </thead>

            <tbody>
              {selectedMaterials.map((item) => {
                const material = materials.find(
                  (m) => m.material_id === item.material_id,
                );

                return (
                  <tr key={item.material_id} className="border-b">
                    <td className="p-3">{material?.material_name}</td>

                    <td className="p-3">
                      <input
                        type="number"
                        min="0"
                        placeholder="Quantity"
                        value={item.quantity}
                        onChange={(e) =>
                          updateMaterial(
                            item.material_id,
                            "quantity",
                            e.target.value,
                          )
                        }
                        className="border p-2 rounded w-28"
                      />
                    </td>

                    <td className="p-3">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Price"
                        value={item.unit_price}
                        onChange={(e) =>
                          updateMaterial(
                            item.material_id,
                            "unit_price",
                            e.target.value,
                          )
                        }
                        className="border p-2 rounded w-28"
                      />
                    </td>

                    <td className="p-3">
                      {(
                        Number(item.quantity || 0) *
                        Number(item.unit_price || 0)
                      ).toFixed(2)}
                    </td>

                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedMaterials((prev) =>
                            prev.filter(
                              (m) => m.material_id !== item.material_id,
                            ),
                          )
                        }
                        className="text-red-600"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {error && <p className="text-red-500 mt-3">{error}</p>}

      <button
        type="submit"
        className="mt-5 bg-blue-600 text-white px-6 py-2 rounded"
      >
        Save Stock
      </button>
    </form>
  );
}
