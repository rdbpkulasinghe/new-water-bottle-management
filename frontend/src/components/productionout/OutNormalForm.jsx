import { useEffect, useState } from "react";

import { getProductionMaterials } from "../../api/rawMaterialStockApi";

export default function OutNormalForm({
  productions,
  productionOutRecords,
  editingRecord,
  onSubmit,
  onCancel,
}) {
  // =====================================================
  // FORM DATA
  // =====================================================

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

  const [errors, setErrors] = useState({});
  const [materials, setMaterials] = useState([]);

  const [labelOwnerType, setLabelOwnerType] = useState("company");

  // =====================================================
  // LOAD MATERIALS
  // =====================================================

  useEffect(() => {
    loadMaterials();
  }, []);

  const loadMaterials = async () => {
    try {
      const res = await getProductionMaterials();

      setMaterials(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
      setMaterials([]);
    }
  };

  // =====================================================
  // EDIT
  // =====================================================

  useEffect(() => {
    if (editingRecord) {
      const customerId =
        editingRecord.customer_id !== null &&
        editingRecord.customer_id !== undefined
          ? String(editingRecord.customer_id)
          : "";

      setFormData({
        production_type: "NORMAL",

        prod_in_id: editingRecord.prod_in_id || "",

        filling_id: "",

        product_id: editingRecord.product_id || "",

        product_type: editingRecord.product_type || "",

        label_material: editingRecord.label_material_id
          ? JSON.stringify({
              material_name_id: editingRecord.label_material_id,
              customer_id: editingRecord.customer_id ?? null,
            })
          : "",

        label_material_id: editingRecord.label_material_id || "",

        customer_id: customerId,

        out_quantity: editingRecord.out_quantity || "",

        remarks: editingRecord.remarks || "",
      });

      if (
        editingRecord.customer_id !== null &&
        editingRecord.customer_id !== undefined &&
        String(editingRecord.customer_id).trim() !== ""
      ) {
        setLabelOwnerType("customer");
      } else {
        setLabelOwnerType("company");
      }
    } else {
      resetForm();
    }

    setErrors({});
  }, [editingRecord]);

  // =====================================================
  // RESET
  // =====================================================

  const resetForm = () => {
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

    setLabelOwnerType("company");
  };

  // =====================================================
  // PRODUCTION CHANGE
  // =====================================================

  const handleProductionChange = (e) => {
    const value = e.target.value;

    const selected = productions.find(
      (p) => String(p.prod_in_id) === String(value),
    );

    if (!selected) {
      setFormData((prev) => ({
        ...prev,
        prod_in_id: "",
        product_id: "",
        label_material: "",
        label_material_id: "",
        customer_id: "",
      }));

      return;
    }

    setFormData((prev) => ({
      ...prev,

      prod_in_id: selected.prod_in_id,

      product_id: selected.product_id || "",

      label_material: "",

      label_material_id: "",

      customer_id: "",
    }));

    setErrors((prev) => ({
      ...prev,
      prod_in_id: "",
      label_material: "",
    }));
  };

  // =====================================================
  // CHANGE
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
  // PRODUCT TYPE
  // =====================================================

  const handleProductTypeChange = (e) => {
    const value = e.target.value;

    setFormData((prev) => ({
      ...prev,

      product_type: value,

      label_material: "",

      label_material_id: "",

      customer_id: Number(value) === 2 ? "" : prev.customer_id,
    }));

    setErrors({});
  };

  // =====================================================
  // LABEL OWNER
  // =====================================================

  const handleLabelOwnerChange = (e) => {
    const value = e.target.value;

    setLabelOwnerType(value);

    setFormData((prev) => ({
      ...prev,

      label_material: "",

      label_material_id: "",

      customer_id: "",
    }));

    setErrors({});
  };

  // =====================================================
  // AVAILABLE PRODUCTIONS
  // =====================================================

  const availableProductions = productions.filter((p) => {
    if ((p.production_type || "NORMAL") !== "NORMAL") {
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
  // MATERIAL TYPE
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

  // =====================================================
  // MATERIAL SIZE
  // =====================================================

  const getMaterialSize = (material) => {
    return (
      material.size_name ||
      material.material_size_name ||
      material.size ||
      material.material_size ||
      material.product_size ||
      material.product_size_name ||
      ""
    );
  };

  // =====================================================
  // NORMALIZE SIZE
  // =====================================================

  const normalizeSize = (value) => {
    if (!value) return "";

    const text = String(value).toLowerCase().trim();

    const mlMatch = text.match(/(\d+(?:\.\d+)?)\s*ml/);

    if (mlMatch) {
      return `${mlMatch[1]}ml`;
    }

    const literMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:l|ltr|liter|litre)/);

    if (literMatch) {
      return `${literMatch[1]}l`;
    }

    return text.replace(/\s+/g, "");
  };

  // =====================================================
  // AVAILABLE LABELS
  // =====================================================

  const availableLabels = materials.filter((material) => {
    const materialType = getMaterialType(material);

    if (materialType !== "label type" && materialType !== "label") {
      return false;
    }

    if (
      material.current_balance !== undefined &&
      material.current_balance !== null &&
      Number(material.current_balance) <= 0
    ) {
      return false;
    }

    const productionSize = normalizeSize(
      selectedProduction?.size ||
        selectedProduction?.size_name ||
        selectedProduction?.product_size ||
        selectedProduction?.product_size_name ||
        "",
    );

    const labelSize = normalizeSize(getMaterialSize(material));

    if (productionSize && labelSize && productionSize !== labelSize) {
      return false;
    }

    const hasCustomer =
      material.customer_id !== null &&
      material.customer_id !== undefined &&
      String(material.customer_id).trim() !== "";

    // COMPANY
    if (labelOwnerType === "company") {
      return !hasCustomer;
    }

    // CUSTOMER
    if (labelOwnerType === "customer") {
      return hasCustomer;
    }

    return false;
  });

  // =====================================================
  // VALIDATE
  // =====================================================

  const validateForm = () => {
    const newErrors = {};

    if (!formData.prod_in_id) {
      newErrors.prod_in_id = "Please select production";
    }

    if (!formData.product_type) {
      newErrors.product_type = "Please select product type";
    }

    if (Number(formData.product_type) === 1) {
      if (!labelOwnerType) {
        newErrors.labelOwnerType = "Please select label owner";
      }

      if (!formData.label_material) {
        newErrors.label_material = "Please select label";
      }
    }

    if (!formData.out_quantity || Number(formData.out_quantity) <= 0) {
      newErrors.out_quantity = "Quantity must be greater than 0";
    }

    return newErrors;
  };

  // =====================================================
  // SUBMIT
  // =====================================================

  const handleSubmit = (e) => {
    e.preventDefault();

    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    onSubmit({
      ...formData,
      production_type: "NORMAL",
    });
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* PRODUCTION */}

      <div>
        <label className="block text-sm font-medium mb-1">Production IN</label>

        <select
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

      {/* PRODUCT TYPE */}

      <div>
        <label className="block text-sm font-medium mb-1">Product Type</label>

        <select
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

      {/* LABEL OWNER */}

      {Number(formData.product_type) === 1 && (
        <div>
          <label className="block text-sm font-medium mb-1">Label Owner</label>

          <select
            value={labelOwnerType}
            onChange={handleLabelOwnerChange}
            className={`w-full border p-2 rounded ${
              errors.labelOwnerType ? "border-red-500" : ""
            }`}
          >
            <option value="">Select Label Owner</option>

            <option value="company">Company</option>

            <option value="customer">Customer</option>
          </select>

          {errors.labelOwnerType && (
            <p className="text-red-500 text-sm">{errors.labelOwnerType}</p>
          )}
        </div>
      )}

      {/* LABEL */}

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

                {label.customer_name
                  ? ` - ${label.customer_name}`
                  : " - Company"}

                {getMaterialSize(label) ? ` | ${getMaterialSize(label)}` : ""}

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

      {/* QUANTITY */}

      <div>
        <label className="block text-sm font-medium mb-1">Out Quantity</label>

        <input
          type="number"
          name="out_quantity"
          value={formData.out_quantity}
          onChange={handleChange}
          min="1"
          placeholder="Out Quantity"
          className={`w-full border p-2 rounded ${
            errors.out_quantity ? "border-red-500" : ""
          }`}
        />

        {errors.out_quantity && (
          <p className="text-red-500 text-sm">{errors.out_quantity}</p>
        )}
      </div>

      {/* REMARKS */}

      <div>
        <label className="block text-sm font-medium mb-1">Remarks</label>

        <textarea
          name="remarks"
          value={formData.remarks}
          onChange={handleChange}
          className="w-full border p-2 rounded"
          rows={3}
          placeholder="Remarks"
        />
      </div>

      {/* BUTTONS */}

      <div className="flex justify-end gap-3 mt-4">
        <button
          type="button"
          onClick={onCancel}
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
  );
}
