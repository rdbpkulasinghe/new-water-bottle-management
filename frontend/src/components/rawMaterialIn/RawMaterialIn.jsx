import { useEffect, useState } from "react";

import { getMaterials } from "../../api/materialApi";

import {
  getRawMaterialIns,
  createRawMaterialIn,
  exportRawMaterialInReport,
} from "../../api/rawMaterialInApi";

import Pagination from "../Pagination";

export default function RawMaterialIn() {
  const [materials, setMaterials] = useState([]);

  const [materialOwner, setMaterialOwner] = useState("COMPANY");

  const [records, setRecords] = useState([]);

  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    material_id: "",
    in_date: "",
    quantity: "",
    unit_price: "",
    invoice_no: "",
  });

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7),
  );

  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  useEffect(() => {
    loadMaterials();
    loadRecords();
  }, []);

  const loadMaterials = async () => {
    try {
      const res = await getMaterials();

      setMaterials(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const filteredMaterials = materials.filter((m) => {
    if (materialOwner === "COMPANY") {
      return m.customer_id === null;
    }

    if (materialOwner === "CUSTOMER") {
      return m.customer_id !== null;
    }

    return true;
  });

  const loadRecords = async () => {
    try {
      const res = await getRawMaterialIns();

      setRecords(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: "",
    }));
  };

  const validateForm = () => {
    let newErrors = {};

    if (!formData.material_id) {
      newErrors.material_id = "Please select material";
    }

    if (!formData.in_date) {
      newErrors.in_date = "Date is required";
    }

    if (!formData.quantity) {
      newErrors.quantity = "Quantity is required";
    } else if (Number(formData.quantity) <= 0) {
      newErrors.quantity = "Quantity must be greater than 0";
    }

    if (!formData.unit_price) {
      newErrors.unit_price = "Unit price is required";
    } else if (Number(formData.unit_price) <= 0) {
      newErrors.unit_price = "Price must be greater than 0";
    }

    if (!formData.invoice_no.trim()) {
      newErrors.invoice_no = "Invoice number is required";
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);

      return;
    }

    try {
      await createRawMaterialIn(formData);

      alert("Stock Added Successfully");

      setFormData({
        material_id: "",
        in_date: "",
        quantity: "",
        unit_price: "",
        invoice_no: "",
      });

      loadRecords();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save record");
    }
  };

  const totalPages = Math.ceil(records.length / rowsPerPage);

  const currentRecords = records.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Raw Material In</h1>

        <div className="flex gap-3">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="border p-2 rounded"
          />

          <button
            onClick={() => exportRawMaterialInReport(selectedMonth)}
            className="bg-green-600 text-white px-4 py-2 rounded"
          >
            Export Excel
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white p-5 rounded-xl shadow mb-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <select
            value={materialOwner}
            onChange={(e) => {
              setMaterialOwner(e.target.value);

              setFormData((prev) => ({
                ...prev,
                material_id: "",
              }));
            }}
            className="border p-3 rounded w-full"
          >
            <option value="COMPANY">Company Material</option>

            <option value="CUSTOMER">Customer Material</option>
          </select>
          {/* MATERIAL */}

          <div>
            <select
              name="material_id"
              value={formData.material_id}
              onChange={handleChange}
              className={`border p-3 rounded w-full ${
                errors.material_id ? "border-red-500" : ""
              }`}
            >
              <option value="">Select Material</option>

              {filteredMaterials.map((m) => (
                <option key={m.material_id} value={m.material_id}>
                  {m.material_name}
                  {m.customer_name ? ` | ${m.customer_name}` : ""}
                  {" | "}
                  {m.supplier_name}
                </option>
              ))}
            </select>

            {errors.material_id && (
              <p className="text-red-500 text-sm">{errors.material_id}</p>
            )}
          </div>

          {/* DATE */}

          <div>
            <input
              type="date"
              name="in_date"
              value={formData.in_date}
              onChange={handleChange}
              className={`border p-3 rounded w-full ${
                errors.in_date ? "border-red-500" : ""
              }`}
            />

            {errors.in_date && (
              <p className="text-red-500 text-sm">{errors.in_date}</p>
            )}
          </div>

          {/* QUANTITY */}

          <div>
            <input
              type="number"
              name="quantity"
              placeholder="Quantity"
              value={formData.quantity}
              onChange={handleChange}
              className={`border p-3 rounded w-full ${
                errors.quantity ? "border-red-500" : ""
              }`}
            />

            {errors.quantity && (
              <p className="text-red-500 text-sm">{errors.quantity}</p>
            )}
          </div>

          {/* PRICE */}

          <div>
            <input
              type="number"
              step="0.01"
              name="unit_price"
              placeholder="Unit Price"
              value={formData.unit_price}
              onChange={handleChange}
              className={`border p-3 rounded w-full ${
                errors.unit_price ? "border-red-500" : ""
              }`}
            />

            {errors.unit_price && (
              <p className="text-red-500 text-sm">{errors.unit_price}</p>
            )}
          </div>

          {/* INVOICE */}

          <div>
            <input
              type="text"
              name="invoice_no"
              placeholder="Invoice No"
              value={formData.invoice_no}
              onChange={handleChange}
              className={`border p-3 rounded w-full ${
                errors.invoice_no ? "border-red-500" : ""
              }`}
            />

            {errors.invoice_no && (
              <p className="text-red-500 text-sm">{errors.invoice_no}</p>
            )}
          </div>
        </div>

        <button className="mt-4 bg-blue-600 text-white px-6 py-2 rounded">
          Save
        </button>
      </form>

      <div className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-gray-100">
              <th className="p-3 text-left">Material</th>
              <th className="p-3 text-left">Date</th>
              <th className="p-3 text-left">Qty</th>
              <th className="p-3 text-left">Unit Price</th>
              <th className="p-3 text-left">Total</th>
              <th className="p-3 text-left">Invoice</th>
              <th className="p-3 text-left">Supplier</th>
            </tr>
          </thead>

          <tbody>
            {currentRecords.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-5 text-center text-gray-500">
                  No records found
                </td>
              </tr>
            ) : (
              currentRecords.map((r) => (
                <tr key={r.raw_in_id} className="border-b">
                  <td className="p-3">{r.material_name}</td>

                  <td className="p-3">{r.in_date?.split("T")[0]}</td>

                  <td className="p-3">{r.quantity}</td>

                  <td className="p-3">{r.unit_price}</td>

                  <td className="p-3">{r.total_price}</td>

                  <td className="p-3">{r.invoice_no}</td>

                  <td className="p-3">{r.supplier_name}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />
    </div>
  );
}
