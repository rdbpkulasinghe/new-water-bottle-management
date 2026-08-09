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
    prod_in_id: "",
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

  useEffect(() => {
    if (editingRecord) {
      setFormData({
        prod_in_id: editingRecord.prod_in_id || "",
        product_type: editingRecord.product_type || "",
        label_material: editingRecord.label_material_id
          ? JSON.stringify({
              material_name_id: editingRecord.label_material_id,
              customer_id: editingRecord.customer_id,
            })
          : "",
        label_material_id: editingRecord.label_material_id || "",
        customer_id: editingRecord.customer_id || "",
        out_quantity: editingRecord.out_quantity || "",
        remarks: editingRecord.remarks || "",
      });
    } else {
      setFormData({
        prod_in_id: "",
        product_id: "",
        product_type: "",
        label_material: "",
        label_material_id: "",
        customer_id: "",
        out_quantity: "",
        remarks: "",
      });
    }
  }, [editingRecord]);

  const [materials, setMaterials] = useState([]);
  useEffect(() => {
    loadMaterials();
  }, []);

  const loadMaterials = async () => {
    const res = await getProductionMaterials();
    setMaterials(res.data);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,

      [name]: value,
    });

    setErrors({
      ...errors,

      [name]: "",
    });
  };

  const validateForm = () => {
    let newErrors = {};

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

    if (Number(formData.product_type) === 1) {
      const label = JSON.parse(formData.label_material);

      payload = {
        ...payload,
        label_material_id: label.material_name_id,
        customer_id: label.customer_id || null,
      };
    }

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
      setError(err.response?.data?.message || "Server Error");
    }
  };

  const availableProductions = productions.filter((p) => {
    const outs =
      productionOutRecords?.filter((out) => out.prod_in_id === p.prod_in_id) ||
      [];

    // If no output exists, show production
    if (outs.length === 0) {
      return true;
    }

    // Check Bottle and Label separately
    const bottleOut = outs
      .filter((out) => Number(out.product_type) === 2)
      .reduce((sum, out) => sum + Number(out.out_quantity), 0);

    const labelOut = outs
      .filter((out) => Number(out.product_type) === 1)
      .reduce((sum, out) => sum + Number(out.out_quantity), 0);

    // Show production if either product type still has balance
    return (
      bottleOut < Number(p.bottle_quantity || p.target_quantity) ||
      labelOut < Number(p.label_quantity || p.target_quantity)
    );
  });

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center">
      <div className="bg-white p-6 rounded-xl w-[450px]">
        <h2 className="text-xl font-bold mb-4">
          {editingRecord ? "Edit Production Out" : "Add Production Out"}
        </h2>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* PRODUCTION IN */}

          <select
            name="prod_in_id"
            value={formData.prod_in_id}
            onChange={handleChange}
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
              </option>
            ))}
          </select>

          {errors.prod_in_id && (
            <p className="text-red-500 text-sm">{errors.prod_in_id}</p>
          )}

          {/* PRODUCT TYPE */}

          <select
            name="product_type"
            value={formData.product_type}
            onChange={handleChange}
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
          {Number(formData.product_type) === 1 && (
            <>
              <select
                name="label_material"
                value={formData.label_material}
                onChange={handleChange}
                className={`w-full border p-2 rounded ${
                  errors.label_material ? "border-red-500" : ""
                }`}
              >
                <option value="">Select Label</option>

                {materials
                  .filter((m) => m.material_type_name === "Label Type")
                  .map((label) => (
                    <option
                      key={`${label.material_name_id}-${label.customer_id}`}
                      value={JSON.stringify({
                        material_name_id: label.material_name_id,
                        customer_id: label.customer_id,
                      })}
                    >
                      {label.material_name}
                      {label.customer_name ? ` - ${label.customer_name}` : ""} (
                      {label.current_balance} {label.unit})
                    </option>
                  ))}
              </select>

              {errors.label_material && (
                <p className="text-red-500 text-sm">{errors.label_material}</p>
              )}
            </>
          )}

          {/* QUANTITY */}

          <input
            type="number"
            name="out_quantity"
            value={formData.out_quantity}
            onChange={handleChange}
            placeholder="Out Quantity"
            className={`w-full border p-2 rounded ${
              errors.out_quantity ? "border-red-500" : ""
            }`}
          />

          {errors.out_quantity && (
            <p className="text-red-500 text-sm">{errors.out_quantity}</p>
          )}

          {/* REMARKS */}

          <textarea
            name="remarks"
            value={formData.remarks}
            onChange={handleChange}
            className="w-full border p-2 rounded"
            placeholder="Remarks"
          />

          {/* BUTTONS */}

          <div className="flex justify-end gap-3 mt-4">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);

                setEditingRecord(null);
              }}
              className="bg-gray-400 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bg-blue-900 text-white px-4 py-2 rounded"
            >
              {editingRecord ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
