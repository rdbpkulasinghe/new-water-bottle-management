import { useEffect, useState } from "react";

import { getUsers } from "../../api/userApi";
import { getShifts } from "../../api/shiftApi";
import { getProductionMaterials } from "../../api/rawMaterialStockApi";
import { createProductionIn } from "../../api/productionApi";
import { getProducts } from "../../api/productApi";
import { getFillings } from "../../api/fillingApi";
import { getBatchNumberSettings } from "../../api/batchNumberSettingsApi";

import NormalForm from "./NormalForm";
import FillingForm from "./FillingForm";

export default function ProductionForm({ setIsOpen, refresh }) {
  const [shifts, setShifts] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [fillings, setFillings] = useState([]);
  const [batchMode, setBatchMode] = useState("DATE");
  const [batchNumber, setBatchNumber] = useState("");

  const [selectedFilling, setSelectedFilling] = useState(null);

  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    production_type: "NORMAL",
    in_date: "",
    shift_id: "",
    operator_id: "",
    product_id: "",
    target_quantity: "",
    remarks: "",
  });

  const [items, setItems] = useState([
    {
      material_name_id: "",
      selected_material: "",
      customer_id: "",
      customer_name: "",
      quantity: "",
    },
  ]);

  useEffect(() => {
    const loadBatchSettings = async () => {
      try {
        const response = await getBatchNumberSettings();
        setBatchMode(response.data.batch_mode);
      } catch (error) {
        console.error("Failed to load batch number settings:", error);
      }
    };

    loadBatchSettings();
  }, []);

  // =========================
  // LOAD DATA
  // =========================

  useEffect(() => {
    loadData();
    loadProducts();
  }, []);

  const loadData = async () => {
    try {
      const shiftRes = await getShifts();
      const stockRes = await getProductionMaterials();
      const userRes = await getUsers();
      const fillingData = await getFillings();
      console.log("PRODUCTION MATERIAL API:", stockRes.data);

      console.log("PRODUCTION MATERIAL API:", stockRes.data);

      setShifts(Array.isArray(shiftRes.data) ? shiftRes.data : []);
      setMaterials(Array.isArray(stockRes.data) ? stockRes.data : []);
      setUsers(Array.isArray(userRes.data) ? userRes.data : []);

      setFillings(
        Array.isArray(fillingData)
          ? fillingData.filter(
              (f) => String(f.status).toUpperCase() === "PENDING",
            )
          : [],
      );
    } catch (err) {
      console.error("Load data error:", err);
    }
      
  };

  const loadProducts = async () => {
    try {
      const res = await getProducts();

      console.log("PRODUCT API:", res.data);
      console.log("PRODUCT API:", res.data);

      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Load products error:", err);
    }
  };

  // =========================
  // GENERAL CHANGE
  // =========================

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

  // =========================
  // PRODUCTION TYPE
  // =========================

  const handleProductionTypeChange = (type) => {
    setFormData((prev) => ({
      ...prev,
      production_type: type,
      product_id: "",
      target_quantity: "",
    }));

    setSelectedFilling(null);

    setItems([
      {
        material_name_id: "",
        selected_material: "",
        customer_id: "",
        customer_name: "",
        quantity: "",
      },
    ]);

    setErrors({});
    setError("");
  };

  // =========================
  // PRODUCT CHANGE
  // =========================

  const handleProductChange = (e) => {
    const productId = Number(e.target.value);

    setFormData((prev) => ({
      ...prev,
      product_id: productId,
    }));

    setErrors((prev) => ({
      ...prev,
      product_id: "",
    }));

    // Product change => clear materials
    setItems([
      {
        material_name_id: "",
        selected_material: "",
        customer_id: "",
        customer_name: "",
        quantity: "",
      },
    ]);
  };

  // =========================
  // FILLING CHANGE
  // =========================

  const handleFillingChange = (e) => {
    const fillingId = e.target.value;

    const filling = fillings.find(
      (f) => String(f.filling_id) === String(fillingId),
    );

    if (!filling) {
      setSelectedFilling(null);

      setFormData((prev) => ({
        ...prev,
        product_id: "",
        target_quantity: "",
      }));

      return;
    }

    setSelectedFilling(filling);

    setFormData((prev) => ({
      ...prev,
      product_id: filling.product_id,
      target_quantity: filling.quantity,
    }));

    // Clear materials when filling changes
    setItems([
      {
        material_name_id: "",
        selected_material: "",
        customer_id: "",
        customer_name: "",
        quantity: "",
      },
    ]);

    setErrors((prev) => ({
      ...prev,
      filling_id: "",
    }));
  };

  // =========================
  // ITEM CHANGE
  // =========================

  const handleItemChange = (index, field, value) => {
    const data = [...items];

    data[index][field] = value;

    setItems(data);

    setErrors((prev) => ({
      ...prev,
      [`${field}_${index}`]: "",
      [`material_${index}`]: "",
      [`quantity_${index}`]: "",
    }));
  };

  // =========================
  // ADD ITEM
  // =========================

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        material_name_id: "",
        selected_material: "",
        customer_id: "",
        customer_name: "",
        quantity: "",
      },
    ]);
  };

  // =========================
  // REMOVE ITEM
  // =========================

  const removeItem = (index) => {
    if (items.length === 1) return;

    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  // =========================
  // SELECTED PRODUCT
  // =========================

  const getSelectedProduct = () => {
    return products.find((p) => p.product_id === Number(formData.product_id));
  };

  // =========================
  // MATERIAL FILTER
  // =========================

  const materialMatchesProduct = (material) => {
    const typeName = String(material.material_type_name || "")
      .toLowerCase()
      .trim();

    // Never show labels
    if (typeName.includes("label")) {
      return false;
    }

    const normalizeSize = (size) => {
      const value = String(size || "")
        .toLowerCase()
        .replace(/\s+/g, "")
        .replace(/litres?|liters?/g, "l")
        .replace(/millilitres?|milliliters?/g, "ml");

      const match = value.match(/^(\d+(?:\.\d+)?)(ml|l)/);

      return match ? `${match[1]}${match[2]}` : "";
    };

    // FILLING MODE
    if (formData.production_type === "FILLING") {
      const materialSize = normalizeSize(material.size_name);

      if (materialSize !== "19l") return false;

      // Hide bottles in filling mode
      if (typeName.includes("bottle")) return false;

      return true;
    }

    // NORMAL MODE - ONLY BOTTLES
    if (!typeName.includes("bottle")) {
      return false;
    }

    if (!formData.product_id) {
      return true;
    }

    const selectedProduct = getSelectedProduct();

    if (!selectedProduct) {
      return true;
    }

    // Check possible product size fields
    const productSize = normalizeSize(
      selectedProduct.size ||
        selectedProduct.product_size ||
        selectedProduct.size_name,
    );

    const materialSize = normalizeSize(material.size_name);

    return (
      productSize !== "" && materialSize !== "" && productSize === materialSize
    );
  };

  useEffect(() => {
    const selectedProduct = products.find(
      (p) => Number(p.product_id) === Number(formData.product_id),
    );

    console.log("SELECTED PRODUCT:", selectedProduct);

    console.log(
      "BOTTLE MATERIALS:",
      materials.filter((m) =>
        String(m.material_name || "")
          .toLowerCase()
          .includes("bottle"),
      ),
    );
  }, [products, materials, formData.product_id]);

  // =========================
  // VALIDATION
  // =========================

  const validateForm = () => {
    const newErrors = {};

    if (!formData.in_date) {
      newErrors.in_date = "Date is required";
    }

    if (!formData.in_date) {
      newErrors.in_date = "Date is required";
    }

    if (batchMode === "MANUAL" && !batchNumber.trim()) {
      newErrors.batch_number = "Batch Number is required";
    }

    if (!formData.shift_id) {
      newErrors.shift_id = "Shift is required";
    }

    if (!formData.operator_id) {
      newErrors.operator_id = "Operator is required";
    }

    // =========================
    // NORMAL
    // =========================
    if (formData.production_type === "NORMAL") {
      if (!formData.product_id) {
        newErrors.product_id = "Product is required";
      }

      if (!formData.target_quantity || Number(formData.target_quantity) <= 0) {
        newErrors.target_quantity = "Target quantity must be greater than 0";
      }
    }

    // =========================
    // FILLING
    // =========================
    if (formData.production_type === "FILLING") {
      if (!selectedFilling) {
        newErrors.filling_id = "Filling record is required";
      }
    }

    // =========================
    // MATERIAL VALIDATION
    // =========================

    items.forEach((item, index) => {
      const hasMaterial = Boolean(item.material_name_id);
      const hasQuantity =
        item.quantity !== "" &&
        item.quantity !== null &&
        item.quantity !== undefined;

      // =========================
      // NORMAL
      // =========================
      if (formData.production_type === "NORMAL") {
        // Material is REQUIRED
        if (!hasMaterial) {
          newErrors[`material_${index}`] = "Material is required";
        }

        // Quantity is REQUIRED
        if (!hasQuantity) {
          newErrors[`quantity_${index}`] = "Quantity is required";
        } else if (Number(item.quantity) <= 0) {
          newErrors[`quantity_${index}`] = "Quantity must be greater than 0";
        }
      }

      // =========================
      // FILLING
      // =========================
      if (formData.production_type === "FILLING") {
        // Completely empty row is allowed
        if (!hasMaterial && !hasQuantity) {
          return;
        }

        // Quantity entered without material
        if (!hasMaterial && hasQuantity) {
          newErrors[`material_${index}`] = "Material is required";
        }

        // Material selected without quantity
        if (hasMaterial && !hasQuantity) {
          newErrors[`quantity_${index}`] = "Quantity is required";
        }

        // Material + invalid quantity
        if (hasMaterial && hasQuantity && Number(item.quantity) <= 0) {
          newErrors[`quantity_${index}`] = "Quantity must be greater than 0";
        }
      }
    });

    return newErrors;
  };
  // =========================
  // SUBMIT
  // =========================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    // =========================
    // TARGET + STOCK CHECK
    // =========================

    for (const item of items) {
      if (!item.material_name_id || !item.quantity) continue;

      const qty = Number(item.quantity);
      const target = Number(formData.target_quantity);

      // Target check
      if (formData.production_type === "NORMAL" && qty > target) {
        setError(`Material quantity cannot exceed Target Quantity (${target})`);
        return;
      }

      // Stock check
      const matchingStocks = materials.filter(
        (m) =>
          Number(m.material_name_id) === Number(item.material_name_id) &&
          (item.customer_id
            ? Number(m.customer_id) === Number(item.customer_id)
            : m.customer_id === null),
      );

      const availableStock = matchingStocks.reduce(
        (total, m) => total + Number(m.current_balance || 0),
        0,
      );

      if (qty > availableStock) {
        setError(`Available stock is only ${availableStock}`);
        return;
      }
    }
    // =========================
    // PAYLOAD
    // =========================

    try {
      await createProductionIn({
        ...formData,

        product_id: Number(formData.product_id),

        batch_number:
          batchMode === "DATE"
            ? formData.in_date.replaceAll("-", "")
            : batchNumber.trim(),

        shift_id: Number(formData.shift_id),

        operator_id: Number(formData.operator_id),

        filling_id:
          formData.production_type === "FILLING"
            ? selectedFilling?.filling_id || null
            : null,

        items: items
          .filter((i) => i.material_name_id)
          .map((i) => ({
            material_name_id: Number(i.material_name_id),
            customer_id: i.customer_id ? Number(i.customer_id) : null,
            quantity: Number(i.quantity),
          })),
      });

      alert("Production Saved");

      refresh();

      setIsOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || "Server Error");
    }
  };

  // =========================
  // RENDER
  // =========================

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white p-6 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <h2 className="text-2xl font-bold mb-4">Add Production In</h2>

        {/* PRODUCTION TYPE SWITCH */}

        <div className="mb-5">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Production Type
          </label>

          <div className="flex bg-gray-100 p-1 rounded-lg w-fit">
            <button
              type="button"
              onClick={() => handleProductionTypeChange("NORMAL")}
              className={`px-6 py-2 rounded-md text-sm font-medium transition ${
                formData.production_type === "NORMAL"
                  ? "bg-white shadow text-blue-700"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Normal
            </button>

            <button
              type="button"
              onClick={() => handleProductionTypeChange("FILLING")}
              className={`px-6 py-2 rounded-md text-sm font-medium transition ${
                formData.production_type === "FILLING"
                  ? "bg-white shadow text-blue-700"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Filling
            </button>
          </div>
        </div>

        {/* ERROR */}

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* DATE */}

          <div>
            <input
              type="date"
              name="in_date"
              value={formData.in_date}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            />

            {errors.in_date && (
              <p className="text-red-600 text-sm">{errors.in_date}</p>
            )}
          </div>

          {/* BATCH NUMBER */}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Batch Number
            </label>

            {batchMode === "DATE" ? (
              <input
                type="text"
                value={
                  formData.in_date ? formData.in_date.replaceAll("-", "") : ""
                }
                readOnly
                placeholder="Select production date first"
                className="w-full border p-2 rounded bg-gray-100"
              />
            ) : (
              <input
                type="text"
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                placeholder="Enter Batch Number"
                className="w-full border p-2 rounded"
              />
            )}
          </div>

          {/* SHIFT */}

          <div>
            <select
              name="shift_id"
              value={formData.shift_id}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option value="">Select Shift</option>

              {shifts.map((s) => (
                <option key={s.shift_id} value={s.shift_id}>
                  {s.shift_name}
                </option>
              ))}
            </select>

            {errors.shift_id && (
              <p className="text-red-600 text-sm">{errors.shift_id}</p>
            )}
          </div>

          {/* OPERATOR */}

          <div>
            <select
              name="operator_id"
              value={formData.operator_id}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option value="">Select Employee</option>

              {users
                .filter((u) => u.role_id === 3)
                .map((u) => (
                  <option key={u.user_id} value={u.user_id}>
                    {u.username}
                  </option>
                ))}
            </select>

            {errors.operator_id && (
              <p className="text-red-600 text-sm">{errors.operator_id}</p>
            )}
          </div>

          {/* =========================
              NORMAL COMPONENT
          ========================= */}

          {formData.production_type === "NORMAL" && (
            <NormalForm
              formData={formData}
              errors={errors}
              products={products}
              handleProductChange={handleProductChange}
              handleChange={handleChange}
            />
          )}

          {/* =========================
              FILLING COMPONENT
          ========================= */}

          {formData.production_type === "FILLING" && (
            <FillingForm
              fillings={fillings}
              selectedFilling={selectedFilling}
              errors={errors}
              handleFillingChange={handleFillingChange}
            />
          )}

          {/* =========================
              MATERIALS
          ========================= */}

          <h3 className="font-bold">Materials</h3>

          {items.map((item, index) => (
            <div key={index} className="mb-3">
              <div className="flex gap-2">
                {/* MATERIAL */}

                <select
                  value={item.selected_material}
                  onChange={(e) => {
                    if (!e.target.value) {
                      handleItemChange(index, "selected_material", "");

                      handleItemChange(index, "material_name_id", "");

                      return;
                    }

                    const data = JSON.parse(e.target.value);

                    const updated = [...items];

                    updated[index] = {
                      ...updated[index],
                      selected_material: e.target.value,
                      material_name_id: data.material_name_id,
                      customer_id: data.customer_id || null,
                      customer_name: data.customer_name || "",
                    };

                    setItems(updated);

                    setErrors((prev) => ({
                      ...prev,
                      [`material_${index}`]: "",
                    }));
                  }}
                  className="border p-2 flex-1 rounded"
                >
                  <option value="">Select Material</option>

                  {materials.filter(materialMatchesProduct).map((m) => (
                    <option
                      key={`${m.owner_type}-${m.material_name_id}-${m.customer_id}`}
                      value={JSON.stringify({
                        material_name_id: m.material_name_id,
                        customer_id: m.customer_id,
                        customer_name: m.customer_name,
                      })}
                    >
                      {m.material_name}
                      {m.owner_type === "customer" && (
                        <>
                          {" - "}
                          {m.customer_name}
                        </>
                      )}{" "}
                      ({m.current_balance} {m.unit})
                    </option>
                  ))}
                </select>

                {/* QUANTITY */}

                <input
                  type="number"
                  min="1"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) =>
                    handleItemChange(index, "quantity", e.target.value)
                  }
                  className="border p-2 w-28 rounded"
                />

                {/* REMOVE */}

                <button
                  type="button"
                  onClick={() => removeItem(index)}
                  className="bg-red-500 text-white px-3 rounded"
                >
                  X
                </button>
              </div>

              {errors[`material_${index}`] && (
                <p className="text-red-600 text-sm">
                  {errors[`material_${index}`]}
                </p>
              )}

              {errors[`quantity_${index}`] && (
                <p className="text-red-600 text-sm">
                  {errors[`quantity_${index}`]}
                </p>
              )}
            </div>
          ))}

          {/* ADD MATERIAL */}

          <button
            type="button"
            onClick={addItem}
            className="bg-green-600 text-white px-3 py-1 rounded"
          >
            + Add Material
          </button>

          {/* REMARKS */}

          <input
            type="text"
            name="remarks"
            placeholder="Remarks"
            value={formData.remarks}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />

          {/* BUTTONS */}

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="bg-gray-400 px-4 py-2 rounded"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bg-blue-900 text-white px-4 py-2 rounded"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
