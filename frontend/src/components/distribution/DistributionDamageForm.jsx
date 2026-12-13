import { useState } from "react";
import { createDistributionDamage } from "../../api/distributionDamageApi";

export default function DistributionDamageForm({
  setIsDamageOpen,
  distributions = [],
}) {
  const [formData, setFormData] = useState({
    distribution_in_id: "",
    damage_stage: "",
    damage_reason: "",
    other_damage_reason: "",
    quantity: "",
    damage_action: "",
    remarks: "",
  });

  const [error, setError] = useState("");

  // =====================================================
  // DAMAGE REASONS
  // =====================================================

  const handlingReasons = [
    "Bottle dropped during handling",
    "Bottle damaged during loading",
    "Bottle damaged during unloading",
    "Bottle damaged during transportation",
    "Bottle broken",
    "Bottle leaking",
    "Bottle cap damaged",
    "Other",
  ];

  const deliveryReasons = [
    "Bottle damaged during delivery",
    "Bottle dropped during delivery",
    "Bottle broken during delivery",
    "Bottle leaking",
    "Customer damaged bottle",
    "Other",
  ];

  // =====================================================
  // GET REASONS
  // =====================================================

  const getDamageReasons = () => {
    if (formData.damage_stage === "Handling") {
      return handlingReasons;
    }

    if (formData.damage_stage === "Delivery") {
      return deliveryReasons;
    }

    return [];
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

    setError("");
  };

  // =====================================================
  // DAMAGE STAGE CHANGE
  // =====================================================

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

  // =====================================================
  // DAMAGE REASON CHANGE
  // =====================================================

  const handleReasonChange = (e) => {
    const value = e.target.value;

    setFormData((prev) => ({
      ...prev,
      damage_reason: value,
      other_damage_reason:
        value === "Other" ? prev.other_damage_reason : "",
    }));

    setError("");
  };

  // =====================================================
  // SUBMIT
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.distribution_in_id) {
      setError("Please select Distribution IN.");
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
      distribution_in_id: Number(formData.distribution_in_id),
      damage_stage: formData.damage_stage,
      damage_reason: finalDamageReason,
      quantity: Number(formData.quantity),
      damage_action: Number(formData.damage_action),
      remarks: formData.remarks.trim(),
    };

    try {
      console.log("DISTRIBUTION DAMAGE DATA:", damageData);

      const response = await createDistributionDamage(damageData);

      console.log(
        "DISTRIBUTION DAMAGE API RESPONSE:",
        response.data
      );

      if (response.data.success) {
        setIsDamageOpen(false);
      } else {
        setError(
          response.data.message ||
            "Failed to record distribution damage."
        );
      }
    } catch (error) {
      console.error(
        "CREATE DISTRIBUTION DAMAGE ERROR:",
        error
      );

      setError(
        error.response?.data?.message ||
          "Failed to record distribution damage. Please try again."
      );
    }
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center p-4 z-50">
      <div className="bg-white p-6 rounded-xl w-full max-w-[450px] max-h-[90vh] overflow-y-auto">

        <h2 className="text-xl font-bold mb-5">
          Add Distribution Damage
        </h2>

        {/* ERROR */}

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">

          {/* =================================================
              DISTRIBUTION IN
          ================================================= */}

          <div>
            <label className="block text-sm font-medium mb-1">
              Distribution IN *
            </label>

            <select
              name="distribution_in_id"
              value={formData.distribution_in_id}
              onChange={handleChange}
              className="w-full border p-2 rounded"
            >
              <option value="">
                Select Distribution IN
              </option>

              {distributions
                .filter((d) => d.status !== "COMPLETED")
                .map((d) => (
                  <option
                    key={d.distribution_in_id}
                    value={d.distribution_in_id}
                  >
                    #{d.distribution_in_id}
                    {" | "}
                    Target: {d.target_quantity}
                    {d.size ? ` | ${d.size}` : ""}
                  </option>
                ))}
            </select>
          </div>

          {/* =================================================
              DAMAGE STAGE
          ================================================= */}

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
              <option value="">
                Select Damage Stage
              </option>

              <option value="Handling">
                Handling
              </option>

              <option value="Delivery">
                Delivery
              </option>
            </select>
          </div>

          {/* =================================================
              DAMAGE REASON
          ================================================= */}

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

          {/* =================================================
              OTHER DAMAGE REASON
          ================================================= */}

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

          {/* =================================================
              QUANTITY
          ================================================= */}

          <div>
            <label className="block text-sm font-medium mb-1">
              Quantity *
            </label>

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

          {/* =================================================
              DAMAGE ACTION
          ================================================= */}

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
              <option value="">
                Select Action
              </option>

              <option value="1">
                Return to Supplier
              </option>

              <option value="2">
                Move to Damage Stock
              </option>

              <option value="3">
                Write Off / Dispose
              </option>
            </select>
          </div>

          {/* =================================================
              REMARKS
          ================================================= */}

          <div>
            <label className="block text-sm font-medium mb-1">
              Remarks
            </label>

            <textarea
              name="remarks"
              value={formData.remarks}
              onChange={handleChange}
              className="w-full border p-2 rounded"
              rows={3}
              placeholder="Remarks"
            />
          </div>

          {/* =================================================
              BUTTONS
          ================================================= */}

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