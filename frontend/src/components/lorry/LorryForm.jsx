import { useEffect, useState } from "react";
import {
  createLorry,
  getLorries,
  updateLorry,
  getLorryOperators,
  getLorryAssignedOperator,
  assignLorryOperator,
} from "../../api/lorryApi";

export default function LorryForm({
  setIsOpen,
  setLorries,
  editingLorry,
  setEditingLorry,
}) {
  const [formData, setFormData] = useState({
    lorry_number: "",
    lorry_name: "",
    driver_name: "",
    driver_phone: "",
  });

  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [operators, setOperators] = useState([]);
  const [selectedOperator, setSelectedOperator] = useState("");

  useEffect(() => {
    if (editingLorry) {
      setFormData({
        lorry_number: editingLorry.lorry_number || "",
        lorry_name: editingLorry.lorry_name || "",
        driver_name: editingLorry.driver_name || "",
        driver_phone: editingLorry.driver_phone || "",
      });
    }
  }, [editingLorry]);

  useEffect(() => {
    const loadOperators = async () => {
      try {
        const res = await getLorryOperators();
        setOperators(res.data);
      } catch (err) {
        console.log(err);
      }
    };

    loadOperators();
  }, []);

  useEffect(() => {
    if (editingLorry) {
      getLorryAssignedOperator(editingLorry.lorry_id)
        .then((res) => {
          setSelectedOperator(res.data?.user_id || "");
        })
        .catch((err) => console.log(err));
    } else {
      setSelectedOperator("");
    }
  }, [editingLorry]);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const newErrors = {};

    if (!formData.lorry_number.trim()) {
      newErrors.lorry_number = "Lorry number is required";
    }

    if (
      formData.driver_phone.trim() &&
      !/^[0-9]{10}$/.test(formData.driver_phone)
    ) {
      newErrors.driver_phone = "Phone must contain 10 digits";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      let lorryId;

      if (editingLorry) {
        lorryId = editingLorry.lorry_id;
        await updateLorry(lorryId, formData);
      } else {
        const createRes = await createLorry(formData);
        lorryId = createRes.data.lorry_id;
      }

      if (selectedOperator) {
        await assignLorryOperator(lorryId, Number(selectedOperator));
      }

      const res = await getLorries();
      setLorries(res.data);

      setIsOpen(false);
      setEditingLorry(null);
    } catch (err) {
      setError(err.response?.data?.message || "Server Error");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50">
      <div className="bg-white p-6 rounded-xl w-[500px]">
        <h2 className="text-xl font-bold mb-4">
          {editingLorry ? "Edit Lorry" : "Add Lorry"}
        </h2>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded mb-3">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            name="lorry_number"
            value={formData.lorry_number}
            onChange={handleChange}
            placeholder="Lorry Number *"
            className="w-full border p-2 rounded"
          />
          {errors.lorry_number && (
            <p className="text-red-600 text-sm">{errors.lorry_number}</p>
          )}

          <input
            name="lorry_name"
            value={formData.lorry_name}
            onChange={handleChange}
            placeholder="Lorry Name"
            className="w-full border p-2 rounded"
          />

          <input
            name="driver_name"
            value={formData.driver_name}
            onChange={handleChange}
            placeholder="Driver Name"
            className="w-full border p-2 rounded"
          />

          <input
            name="driver_phone"
            value={formData.driver_phone}
            onChange={handleChange}
            placeholder="Driver Phone"
            className="w-full border p-2 rounded"
          />
          {errors.driver_phone && (
            <p className="text-red-600 text-sm">{errors.driver_phone}</p>
          )}

          {/* Lorry Operator */}
          <div>
            <label className="block mb-1 font-medium">
              Assign Lorry Operator
            </label>

            <select
              value={selectedOperator}
              onChange={(e) => setSelectedOperator(e.target.value)}
              className="w-full border p-2 rounded"
            >
              <option value="">Select Operator</option>

              {operators.map((operator) => (
                <option key={operator.user_id} value={operator.user_id}>
                  {operator.username}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                setEditingLorry(null);
              }}
              className="bg-gray-400 text-white px-4 py-2 rounded"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bg-blue-900 text-white px-4 py-2 rounded"
            >
              {editingLorry ? "Update" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
