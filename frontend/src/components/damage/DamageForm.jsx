import { useState } from "react";
import { createDamage } from "../../api/damageApi";
import { getProductionDamageMaterials } from "../../api/rawMaterialStockApi";

export default function DamageForm({
  setIsDamageOpen,
  productions = [],
  customers = [],
  materials = [],
}) {
  const [formData, setFormData] = useState({
    prod_in_id: "",
    damage_stage: "",
    damage_reason: "",
    other_damage_reason: "",
    owner_type: "Company",
    customer_id: "",
    material_id: "",
    quantity: "",
    damage_action: "",
    remarks: "",
    replacement_status: "Pending",
  });

  const [error, setError] = useState("");
  const [damageMaterials, setDamageMaterials] = useState([]);

  const fillingReasons = [
    "Filling machine damage",
    "Capping machine damage",
    "Overfilling",
    "Underfilling",
    "Bottle stuck in filling machine",
    "Bottle dropped during filling",
    "Bottle damaged during filling",
    "Other",
  ];

  const labellingReasons = [
    "Label machine damage",
    "Label peeling",
    "Label torn",
    "Incorrect label",
    "Label misalignment",
    "Bottle damaged during labelling",
    "Bottle dropped during labelling",
    "Other",
  ];

  const getDamageReasons = () => {
    if (formData.damage_stage === "Filling") {
      return fillingReasons;
    }

    if (formData.damage_stage === "Labelling") {
      return labellingReasons;
    }

    return [];
  };

  const loadDamageMaterials = async (prodInId) => {
    try {
      if (!prodInId) {
        setDamageMaterials([]);
        return;
      }

      const res = await getProductionDamageMaterials(prodInId);
      setDamageMaterials(res.data);
    } catch (error) {
      console.error("Failed to load damage materials:", error);
      setDamageMaterials([]);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  const handleStageChange = (e) => {
    const value = e.target.value;

    setFormData((prev) => ({
      ...prev,
      damage_stage: value,
      damage_reason: "",
      other_damage_reason: "",
    }));

    setError("");
  };

  const handleReasonChange = (e) => {
    const value = e.target.value;

    setFormData((prev) => ({
      ...prev,
      damage_reason: value,
      other_damage_reason: value === "Other" ? prev.other_damage_reason : "",
    }));

    setError("");
  };

  const handleOwnerChange = (e) => {
    const value = e.target.value;

    setFormData((prev) => ({
      ...prev,
      owner_type: value,
      customer_id: "",
      material_id: "",
    }));

    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.prod_in_id) {
      setError("Please select Production IN.");
      return;
    }

    if (!formData.damage_stage) {
      setError("Please select damage stage.");
      return;
    }

    if (!formData.damage_reason) {
      setError("Please select damage reason.");
      return;
    }

    if (
      formData.damage_reason === "Other" &&
      !formData.other_damage_reason.trim()
    ) {
      setError("Please enter the damage reason.");
      return;
    }

    if (formData.owner_type === "Customer" && !formData.customer_id) {
      setError("Please select Customer.");
      return;
    }

    if (!formData.material_id) {
      setError("Please select damaged material.");
      return;
    }

    if (!formData.quantity || Number(formData.quantity) <= 0) {
      setError("Quantity must be greater than 0.");
      return;
    }

    if (!formData.damage_action) {
      setError("Please select damage action.");
      return;
    }

    const finalDamageReason =
      formData.damage_reason === "Other"
        ? formData.other_damage_reason.trim()
        : formData.damage_reason;

    const damageData = {
      prod_in_id: Number(formData.prod_in_id),
      damage_stage: formData.damage_stage,
      damage_reason: finalDamageReason,
      owner_type: formData.owner_type,
      customer_id:
        formData.owner_type === "Customer"
          ? Number(formData.customer_id)
          : null,
      material_id: Number(formData.material_id),
      quantity: Number(formData.quantity),
      damage_action: Number(formData.damage_action),
      replacement_status: formData.replacement_status,
      remarks: formData.remarks.trim(),
    };

    try {
      console.log("DAMAGE DATA:", damageData);

      const response = await createDamage(damageData);

      console.log("DAMAGE API RESPONSE:", response.data);

      if (response.data.success) {
        setIsDamageOpen(false);
      } else {
        setError(response.data.message || "Failed to record damage.");
      }
    } catch (error) {
      console.error("CREATE DAMAGE ERROR:", error);

      setError(
        error.response?.data?.message ||
          "Failed to record damage. Please try again.",
      );
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center p-4 z-50">
      <div className="bg-white p-6 rounded-xl w-full max-w-[450px] max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-5">Add Damage</h2>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* PRODUCTION IN */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Production IN *
            </label>

            <select
              name="prod_in_id"
              value={formData.prod_in_id}
              onChange={(e) => {
                const value = e.target.value;

                setFormData((prev) => ({
                  ...prev,
                  prod_in_id: value,
                  material_id: "",
                }));

                loadDamageMaterials(value);
                setError("");
              }}
              className="w-full border p-2 rounded"
            >
              <option value="">Select Production IN</option>

              {productions
                .filter((p) => p.status !== "COMPLETED")
                .map((p) => (
                  <option key={p.prod_in_id} value={p.prod_in_id}>
                    #{p.prod_in_id} | Target: {p.target_quantity}
                    {p.size ? ` | ${p.size}` : ""}
                  </option>
                ))}
            </select>
          </div>

          {/* DAMAGE STAGE */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Damage Stage *
            </label>

            <select
              name="damage_stage"
              value={formData.damage_stage}
              onChange={handleStageChange}
              className="w-full border p-2 rounded"
            >
              <option value="">Select Damage Stage</option>
              <option value="Filling">Filling</option>
              <option value="Labelling">Labelling</option>
            </select>
          </div>

          {/* DAMAGE REASON */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Damage Reason *
            </label>

            <select
              name="damage_reason"
              value={formData.damage_reason}
              onChange={handleReasonChange}
              disabled={!formData.damage_stage}
              className="w-full border p-2 rounded disabled:bg-gray-100"
            >
              <option value="">
                {formData.damage_stage
                  ? "Select Damage Reason"
                  : "Select Damage Stage First"}
              </option>

              {getDamageReasons().map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </select>
          </div>

          {/* OTHER REASON */}
          {formData.damage_reason === "Other" && (
            <div>
              <label className="block text-sm font-medium mb-1">
                Specify Damage Reason *
              </label>

              <input
                type="text"
                name="other_damage_reason"
                value={formData.other_damage_reason}
                onChange={handleChange}
                placeholder="Enter damage reason"
                className="w-full border p-2 rounded"
              />
            </div>
          )}

          {/* OWNER TYPE */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Stock Owner *
            </label>

            <select
              name="owner_type"
              value={formData.owner_type}
              onChange={handleOwnerChange}
              className="w-full border p-2 rounded"
            >
              <option value="Company">Company</option>
              <option value="Customer">Customer</option>
            </select>
          </div>

          {/* CUSTOMER */}
          {formData.owner_type === "Customer" && (
            <div>
              <label className="block text-sm font-medium mb-1">
                Customer *
              </label>

              <select
                name="customer_id"
                value={formData.customer_id}
                onChange={handleChange}
                className="w-full border p-2 rounded"
              >
                <option value="">Select Customer</option>

                {[
                  ...new Map(
                    damageMaterials
                      .filter(
                        (material) =>
                          material.owner_type === "customer" &&
                          Number(material.current_balance) > 0,
                      )
                      .map((material) => [
                        Number(material.customer_id),
                        customers.find(
                          (customer) =>
                            Number(customer.customer_id) ===
                            Number(material.customer_id),
                        ),
                      ])
                      .filter(([, customer]) => customer),
                  ).values(),
                ].map((customer) => (
                  <option
                    key={customer.customer_id}
                    value={customer.customer_id}
                  >
                    {customer.customer_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* DAMAGED MATERIAL */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Damaged Material *
            </label>

            <select
              name="material_id"
              value={formData.material_id}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option value="">Select Damaged Material</option>

              {damageMaterials
                .filter((material) =>
                  formData.owner_type === "Company"
                    ? material.owner_type === "company" &&
                      Number(material.current_balance) > 0
                    : material.owner_type === "customer" &&
                      Number(material.customer_id) ===
                        Number(formData.customer_id) &&
                      Number(material.current_balance) > 0,
                )
                .map((material) => (
                  <option
                    key={material.material_id}
                    value={material.material_id}
                  >
                    {material.material_name} | {material.size_name} | Balance:{" "}
                    {material.current_balance}
                  </option>
                ))}
            </select>
          </div>

          {/* QUANTITY */}
          <div>
            <label className="block text-sm font-medium mb-1">Quantity *</label>

            <input
              type="number"
              name="quantity"
              value={formData.quantity}
              onChange={handleChange}
              min="1"
              placeholder="Damaged Quantity"
              className="w-full border p-2 rounded"
            />
          </div>

          {/* DAMAGE ACTION */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Damage Action *
            </label>

            <select
              name="damage_action"
              value={formData.damage_action}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option value="">Select Action</option>
              <option value="1">Return to Supplier</option>
              <option value="2">Move to Damage Stock</option>
              <option value="3">Write Off / Dispose</option>
            </select>
          </div>
          {/* REPLACEMENT STATUS */}
          <div>
            <label className="block text-sm font-medium mb-1">
              Replacement Status *
            </label>

            <select
              name="replacement_status"
              value={formData.replacement_status}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option value="Pending">Pending</option>
              <option value="Done">Replacement Done</option>
              <option value="Not Done">Replacement Not Done</option>
            </select>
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
              onClick={() => setIsDamageOpen(false)}
              className="bg-gray-400 hover:bg-gray-500 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded"
            >
              Save Damage
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
