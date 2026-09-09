import { useEffect, useState } from "react";

import {
  createProductionOut,
  updateProductionOut,
  getProductionOut,
} from "../../api/productionOutApi";

import { getProductionMaterials } from "../../api/rawMaterialStockApi";

export default function ProductionOutForm({
  setIsOpen,
  setRecords,
  productions,
  productionOutRecords,
  editingRecord,
  setEditingRecord,
}) {
  const [formData, setFormData] = useState({
    production_type: "NORMAL",
    prod_in_id: "",
    filling_id: "",
    product_id: "",
    product_type: "",
    label_material: "",
    label_material_id: "",
    customer_id: "",
    out_quantity: "",
    remarks: "",
  });

  const [error, setError] = useState("");
  const [errors, setErrors] = useState({});
  const [materials, setMaterials] = useState([]);

  // =====================================================
  // LOAD MATERIALS
  // =====================================================

  useEffect(() => {
    loadMaterials();
  }, []);

  const loadMaterials = async () => {
    try {
      const res = await getProductionMaterials();

      console.log("PRODUCTION MATERIALS:", res.data);

      setMaterials(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Failed to load materials:", err);
      setMaterials([]);
    }
  };

  // =====================================================
  // EDIT / RESET
  // =====================================================

  useEffect(() => {
    if (editingRecord) {
      setFormData({
        production_type: editingRecord.production_type || "NORMAL",
        prod_in_id: editingRecord.prod_in_id || "",
        filling_id: editingRecord.filling_id || "",
        product_id: editingRecord.product_id || "",
        product_type: editingRecord.product_type || "",

        label_material: editingRecord.label_material_id
          ? JSON.stringify({
              material_name_id: editingRecord.label_material_id,
              customer_id: editingRecord.customer_id ?? null,
            })
          : "",

        label_material_id: editingRecord.label_material_id || "",
        customer_id: editingRecord.customer_id ?? "",
        out_quantity: editingRecord.out_quantity || "",
        remarks: editingRecord.remarks || "",
      });
    } else {
      setFormData({
        production_type: "NORMAL",
        prod_in_id: "",
        filling_id: "",
        product_id: "",
        product_type: "",
        label_material: "",
        label_material_id: "",
        customer_id: "",
        out_quantity: "",
        remarks: "",
      });
    }

    setErrors({});
    setError("");
  }, [editingRecord]);

  // =====================================================
  // NORMAL / FILLING SWITCH
  // =====================================================

  const handleProductionTypeChange = (type) => {
    setFormData({
      production_type: type,
      prod_in_id: "",
      filling_id: "",
      product_id: "",
      product_type: "",
      label_material: "",
      label_material_id: "",
      customer_id: "",
      out_quantity: "",
      remarks: "",
    });

    setErrors({});
    setError("");
  };

  // =====================================================
  // PRODUCTION IN CHANGE
  // =====================================================

  const handleProductionChange = (e) => {
    const value = e.target.value;

    const selectedProduction = productions.find(
      (p) => String(p.prod_in_id) === String(value),
    );

    if (!selectedProduction) {
      setFormData((prev) => ({
        ...prev,
        prod_in_id: "",
        filling_id: "",
        product_id: "",
        label_material: "",
        label_material_id: "",
        customer_id: "",
      }));

      return;
    }

    const productionType =
      selectedProduction.production_type || formData.production_type;

    setFormData((prev) => ({
      ...prev,

      prod_in_id: selectedProduction.prod_in_id,

      production_type: productionType,

      filling_id:
        productionType === "FILLING" ? selectedProduction.filling_id || "" : "",

      product_id: selectedProduction.product_id || "",

      customer_id:
        productionType === "FILLING"
          ? (selectedProduction.customer_id ?? "")
          : "",

      label_material: "",
      label_material_id: "",
    }));

    setErrors((prev) => ({
      ...prev,
      prod_in_id: "",
      label_material: "",
    }));
  };

  // =====================================================
  // GENERAL CHANGE
  // =====================================================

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

  // =====================================================
  // PRODUCT TYPE CHANGE
  // =====================================================

  const handleProductTypeChange = (e) => {
    const value = e.target.value;

    setFormData((prev) => ({
      ...prev,

      product_type: value,

      ...(Number(value) === 2
        ? {
            label_material: "",
            label_material_id: "",

            customer_id:
              prev.production_type === "NORMAL" ? "" : prev.customer_id,
          }
        : {}),
    }));

    setErrors((prev) => ({
      ...prev,
      product_type: "",
      label_material: "",
    }));
  };

  // =====================================================
  // AVAILABLE PRODUCTIONS
  // =====================================================

  const availableProductions = productions.filter((p) => {
    const productionType = p.production_type || "NORMAL";

    if (productionType !== formData.production_type) {
      return false;
    }

    const outs =
      productionOutRecords?.filter(
        (out) => Number(out.prod_in_id) === Number(p.prod_in_id),
      ) || [];

    if (outs.length === 0) {
      return true;
    }

    const bottleOut = outs
      .filter((out) => Number(out.product_type) === 2)
      .reduce((sum, out) => sum + Number(out.out_quantity || 0), 0);

    const labelOut = outs
      .filter((out) => Number(out.product_type) === 1)
      .reduce((sum, out) => sum + Number(out.out_quantity || 0), 0);

    return (
      bottleOut < Number(p.bottle_quantity || p.target_quantity || 0) ||
      labelOut < Number(p.label_quantity || p.target_quantity || 0)
    );
  });

  // =====================================================
  // SELECTED PRODUCTION
  // =====================================================

  const selectedProduction = productions.find(
    (p) => Number(p.prod_in_id) === Number(formData.prod_in_id),
  );

  // =====================================================
  // GET FILLING SIZE
  // =====================================================

  const selectedFillingSize =
    selectedProduction?.size ||
    selectedProduction?.size_name ||
    selectedProduction?.product_size ||
    selectedProduction?.product_size_name ||
    "";

  // =====================================================
  // AVAILABLE LABELS
  // =====================================================
  //
  // IMPORTANT:
  //
  // NORMAL  -> ALL LABELS
  // FILLING -> ALL LABELS
  //
  // No size filter
  // No company/customer filter
  //
  // Only:
  // 1. Label type
  // 2. Stock available
  //
  // =====================================================

  const getMaterialType = (material) => {
    return String(
      material.material_type_name ||
        material.material_type ||
        material.type_name ||
        "",
    )
      .trim()
      .toLowerCase();
  };

  const getMaterialSize = (material) => {
    return (
      material.size_name ||
      material.material_size_name ||
      material.size ||
      material.material_size ||
      ""
    );
  };

  const availableLabels = materials.filter((material) => {
    // =================================================
    // ONLY LABEL MATERIALS
    // =================================================

    const materialType = getMaterialType(material);

    if (materialType !== "label type" && materialType !== "label") {
      return false;
    }

    // =================================================
    // ONLY AVAILABLE STOCK
    // =================================================

    if (
      material.current_balance !== undefined &&
      material.current_balance !== null &&
      Number(material.current_balance) <= 0
    ) {
      return false;
    }

    // =================================================
    // NORMAL + FILLING
    // =================================================
    //
    // BOTH SHOW ALL LABELS
    //

    return true;
  });

  // =====================================================
  // VALIDATION
  // =====================================================

  const validateForm = () => {
    const newErrors = {};

    if (!formData.production_type) {
      newErrors.production_type = "Please select production type";
    }

    if (!formData.prod_in_id) {
      newErrors.prod_in_id = "Please select production";
    }

    if (!formData.product_type) {
      newErrors.product_type = "Please select product type";
    }

    if (Number(formData.product_type) === 1 && !formData.label_material) {
      newErrors.label_material = "Please select label";
    }

    if (!formData.out_quantity || Number(formData.out_quantity) <= 0) {
      newErrors.out_quantity = "Quantity must be greater than 0";
    }

    return newErrors;
  };

  // =====================================================
  // SUBMIT
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setErrors({});

    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    let payload = {
      ...formData,
      out_date: new Date().toISOString().split("T")[0],
    };

    // =================================================
    // LABEL DATA
    // =================================================

    if (Number(formData.product_type) === 1) {
      try {
        const label = JSON.parse(formData.label_material);

        payload.label_material_id = label.material_name_id;

        // =================================================
        // IMPORTANT
        //
        // Filling label customer_id:
        // selected label's customer_id is used
        //
        // Normal label:
        // selected label's customer_id is used
        // =================================================

        payload.customer_id = label.customer_id ?? null;
      } catch (err) {
        setError("Invalid label selection");
        return;
      }
    }

    // =================================================
    // NORMAL
    // =================================================

    if (formData.production_type === "NORMAL") {
      payload.filling_id = null;
    }

    // =================================================
    // FILLING
    // =================================================

    if (formData.production_type === "FILLING") {
      payload.filling_id = formData.filling_id || null;
    }

    console.log("PRODUCTION OUT PAYLOAD:", payload);

    // =================================================
    // SAVE
    // =================================================

    try {
      if (editingRecord) {
        await updateProductionOut(editingRecord.prod_out_id, payload);
      } else {
        await createProductionOut(payload);
      }

      const res = await getProductionOut();

      setRecords(res.data);

      setIsOpen(false);

      setEditingRecord(null);
    } catch (err) {
      console.error("Production Out Error:", err);

      setError(err.response?.data?.message || "Server Error");
    }
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center p-4 z-50">
      <div className="bg-white p-6 rounded-xl w-full max-w-[450px] max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-4">
          {editingRecord ? "Edit Production Out" : "Add Production Out"}
        </h2>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* =================================================
              NORMAL / FILLING
          ================================================= */}

          <div>
            <label className="block text-sm font-medium mb-2">
              Production Type
            </label>

            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                type="button"
                onClick={() => handleProductionTypeChange("NORMAL")}
                className={`flex-1 py-2 rounded-md font-medium transition ${
                  formData.production_type === "NORMAL"
                    ? "bg-blue-900 text-white"
                    : "text-gray-600 hover:bg-gray-200"
                }`}
              >
                Normal
              </button>

              <button
                type="button"
                onClick={() => handleProductionTypeChange("FILLING")}
                className={`flex-1 py-2 rounded-md font-medium transition ${
                  formData.production_type === "FILLING"
                    ? "bg-blue-900 text-white"
                    : "text-gray-600 hover:bg-gray-200"
                }`}
              >
                Filling
              </button>
            </div>
          </div>

          {/* =================================================
              PRODUCTION IN
          ================================================= */}

          <div>
            <label className="block text-sm font-medium mb-1">
              Production IN
            </label>

            <select
              name="prod_in_id"
              value={formData.prod_in_id}
              onChange={handleProductionChange}
              className={`w-full border p-2 rounded ${
                errors.prod_in_id ? "border-red-500" : ""
              }`}
            >
              <option value="">Select Production IN</option>

              {availableProductions.map((p) => (
                <option key={p.prod_in_id} value={p.prod_in_id}>
                  #{p.prod_in_id}
                  {" | "}
                  Target: {p.target_quantity}
                  {p.size ? ` | ${p.size}` : ""}
                </option>
              ))}
            </select>

            {errors.prod_in_id && (
              <p className="text-red-500 text-sm">{errors.prod_in_id}</p>
            )}
          </div>

          {/* =================================================
              FILLING INFO
          ================================================= */}

          {formData.production_type === "FILLING" && selectedProduction && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="font-semibold">Filling ID</span>

                  <div>{formData.filling_id || "-"}</div>
                </div>

                <div>
                  <span className="font-semibold">Size</span>

                  <div>{selectedFillingSize || "-"}</div>
                </div>
              </div>

              {selectedProduction.customer_name && (
                <div className="text-sm mt-2">
                  <span className="font-semibold">Customer</span>

                  <div>{selectedProduction.customer_name}</div>
                </div>
              )}

              <div className="text-xs text-blue-700 mt-2">
                All available label stocks are displayed.
              </div>
            </div>
          )}

          {/* =================================================
              PRODUCT TYPE
          ================================================= */}

          <div>
            <label className="block text-sm font-medium mb-1">
              Product Type
            </label>

            <select
              name="product_type"
              value={formData.product_type}
              onChange={handleProductTypeChange}
              className={`w-full border p-2 rounded ${
                errors.product_type ? "border-red-500" : ""
              }`}
            >
              <option value="">Select Product Type</option>

              <option value={1}>Label</option>

              <option value={2}>Bottle</option>
            </select>

            {errors.product_type && (
              <p className="text-red-500 text-sm">{errors.product_type}</p>
            )}
          </div>

          {/* =================================================
              LABEL
          ================================================= */}

          {Number(formData.product_type) === 1 && (
            <div>
              <label className="block text-sm font-medium mb-1">Label</label>

              <select
                name="label_material"
                value={formData.label_material}
                onChange={handleChange}
                className={`w-full border p-2 rounded ${
                  errors.label_material ? "border-red-500" : ""
                }`}
              >
                <option value="">Select Label</option>

                {availableLabels.map((label) => (
                  <option
                    key={`${label.material_name_id}-${label.customer_id ?? "company"}`}
                    value={JSON.stringify({
                      material_name_id: label.material_name_id,

                      customer_id: label.customer_id ?? null,
                    })}
                  >
                    {label.material_name}

                    {label.customer_name ? ` - ${label.customer_name}` : ""}

                    {getMaterialSize(label)
                      ? ` | ${getMaterialSize(label)}`
                      : ""}

                    {label.current_balance !== undefined &&
                    label.current_balance !== null
                      ? ` (${label.current_balance} ${label.unit || "pcs"})`
                      : ""}
                  </option>
                ))}
              </select>

              {availableLabels.length === 0 && (
                <p className="text-gray-500 text-xs mt-1">
                  No label stock available.
                </p>
              )}

              {errors.label_material && (
                <p className="text-red-500 text-sm">{errors.label_material}</p>
              )}
            </div>
          )}

          {/* =================================================
              QUANTITY
          ================================================= */}

          <div>
            <label className="block text-sm font-medium mb-1">
              Out Quantity
            </label>

            <input
              type="number"
              name="out_quantity"
              value={formData.out_quantity}
              onChange={handleChange}
              placeholder="Out Quantity"
              min="1"
              className={`w-full border p-2 rounded ${
                errors.out_quantity ? "border-red-500" : ""
              }`}
            />

            {errors.out_quantity && (
              <p className="text-red-500 text-sm">{errors.out_quantity}</p>
            )}
          </div>

          {/* =================================================
              REMARKS
          ================================================= */}

          <div>
            <label className="block text-sm font-medium mb-1">Remarks</label>

            <textarea
              name="remarks"
              value={formData.remarks}
              onChange={handleChange}
              className="w-full border p-2 rounded"
              placeholder="Remarks"
              rows={3}
            />
          </div>

          {/* =================================================
              BUTTONS
          ================================================= */}

          <div className="flex justify-end gap-3 mt-4">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setEditingRecord(null);
              }}
              className="bg-gray-400 hover:bg-gray-500 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bg-blue-900 hover:bg-blue-800 text-white px-4 py-2 rounded"
            >
              {editingRecord ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
