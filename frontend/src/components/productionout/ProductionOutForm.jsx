import { useEffect, useState } from "react";

import {
  createProductionOut,
  updateProductionOut,
  getProductionOut,
} from "../../api/productionOutApi";

import OutNormalForm from "./OutNormalForm";
import OutFillingForm from "./OutFillingForm";

export default function ProductionOutForm({
  setIsOpen,
  setRecords,
  productions,
  productionOutRecords,
  editingRecord,
  setEditingRecord,
}) {
  const [productionType, setProductionType] = useState(
    editingRecord?.production_type || "NORMAL",
  );

  const [error, setError] = useState("");

  // =====================================================
  // RESET / EDIT
  // =====================================================

  useEffect(() => {
    setProductionType(editingRecord?.production_type || "NORMAL");

    setError("");
  }, [editingRecord]);

  // =====================================================
  // SWITCH PRODUCTION TYPE
  // =====================================================

  const handleProductionTypeChange = (type) => {
    setProductionType(type);
    setError("");
  };

  // =====================================================
  // SUBMIT
  // =====================================================

  const handleSubmit = async (formData) => {
    try {
      setError("");

      let payload = {
        ...formData,

        production_type: productionType,

        out_date: new Date().toISOString().split("T")[0],
      };

      // =================================================
      // LABEL DATA
      // =================================================

      if (Number(formData.product_type) === 1) {
        /*
          NORMAL:
          Label is mandatory.
          OutNormalForm handles validation.

          FILLING:
          Label is OPTIONAL.

          Example:
          Out Quantity = 40
          Label Used Quantity = 5
          Label = selected
        */

        if (formData.label_material) {
          try {
            const label = JSON.parse(formData.label_material);

            payload.label_material_id = label.material_name_id || null;

            // ===========================================
            // NORMAL
            // ===========================================

            if (productionType === "NORMAL") {
              payload.customer_id = label.customer_id ?? null;

              payload.filling_id = null;
            }

            // ===========================================
            // FILLING
            // ===========================================

            if (productionType === "FILLING") {
              payload.customer_id = null;

              payload.filling_id = formData.filling_id || null;
            }
          } catch (err) {
            console.error("Invalid label JSON:", err);

            setError("Invalid label selection");

            return;
          }
        } else {
          // ===========================================
          // NO LABEL SELECTED
          // ===========================================

          payload.label_material_id = null;

          if (productionType === "FILLING") {
            payload.customer_id = null;

            payload.filling_id = formData.filling_id || null;
          }
        }
      }

      // =================================================
      // NORMAL
      // =================================================

      if (productionType === "NORMAL") {
        payload.filling_id = null;

        /*
          Normal label quantity is same as out quantity
          unless handled by OutNormalForm/backend.
        */
      }

      // =================================================
      // FILLING
      // =================================================

      if (productionType === "FILLING") {
        payload.filling_id = formData.filling_id || null;

        payload.customer_id = null;

        // ===============================================
        // OUT QUANTITY
        // ===============================================

        if (
          formData.out_quantity !== "" &&
          formData.out_quantity !== null &&
          formData.out_quantity !== undefined
        ) {
          payload.out_quantity = Number(formData.out_quantity);
        }

        // ===============================================
        // LABEL USED QUANTITY
        // ===============================================

        /*
          IMPORTANT:

          This is separate from out_quantity.

          Example:
          out_quantity = 40
          label_used_quantity = 5
        */

        if (
          formData.label_used_quantity !== "" &&
          formData.label_used_quantity !== null &&
          formData.label_used_quantity !== undefined
        ) {
          payload.label_used_quantity = Number(formData.label_used_quantity);
        } else {
          payload.label_used_quantity = 0;
        }
      }

      // =================================================
      // GENERAL QUANTITY
      // =================================================

      if (
        productionType === "NORMAL" &&
        formData.out_quantity !== "" &&
        formData.out_quantity !== null &&
        formData.out_quantity !== undefined
      ) {
        payload.out_quantity = Number(formData.out_quantity);
      }

      // =================================================
      // LOG
      // =================================================

      console.log("PRODUCTION OUT PAYLOAD:", payload);

      // =================================================
      // SAVE
      // =================================================

      if (editingRecord) {
        await updateProductionOut(editingRecord.prod_out_id, payload);
      } else {
        await createProductionOut(payload);
      }

      // =================================================
      // REFRESH
      // =================================================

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
  // CLOSE
  // =====================================================

  const handleClose = () => {
    setIsOpen(false);
    setEditingRecord(null);
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center p-4 z-50">
      <div className="bg-white p-6 rounded-xl w-full max-w-[450px] max-h-[90vh] overflow-y-auto">
        {/* TITLE */}

        <h2 className="text-xl font-bold mb-4">
          {editingRecord ? "Edit Production Out" : "Add Production Out"}
        </h2>

        {/* SERVER ERROR */}

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
            {error}
          </div>
        )}

        {/* =================================================
            PRODUCTION TYPE
        ================================================= */}

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">
            Production Type
          </label>

          <div className="flex bg-gray-100 rounded-lg p-1">
            {/* NORMAL */}

            <button
              type="button"
              onClick={() => handleProductionTypeChange("NORMAL")}
              className={`flex-1 py-2 rounded-md font-medium transition ${
                productionType === "NORMAL"
                  ? "bg-blue-900 text-white"
                  : "text-gray-600 hover:bg-gray-200"
              }`}
            >
              Normal
            </button>

            {/* FILLING */}

            <button
              type="button"
              onClick={() => handleProductionTypeChange("FILLING")}
              className={`flex-1 py-2 rounded-md font-medium transition ${
                productionType === "FILLING"
                  ? "bg-blue-900 text-white"
                  : "text-gray-600 hover:bg-gray-200"
              }`}
            >
              Filling
            </button>
          </div>
        </div>

        {/* =================================================
            NORMAL FORM
        ================================================= */}

        {productionType === "NORMAL" && (
          <OutNormalForm
            productions={productions}
            productionOutRecords={productionOutRecords}
            editingRecord={editingRecord}
            onSubmit={handleSubmit}
            onCancel={handleClose}
          />
        )}

        {/* =================================================
            FILLING FORM
        ================================================= */}

        {productionType === "FILLING" && (
          <OutFillingForm
            productions={productions}
            productionOutRecords={productionOutRecords}
            editingRecord={editingRecord}
            onSubmit={handleSubmit}
            onCancel={handleClose}
          />
        )}
      </div>
    </div>
  );
}
