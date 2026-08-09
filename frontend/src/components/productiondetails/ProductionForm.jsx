import { useEffect, useState } from "react";

import { getUsers } from "../../api/userApi";
import { getShifts } from "../../api/shiftApi";
import { getProductionMaterials } from "../../api/rawMaterialStockApi";
import { createProductionIn } from "../../api/productionApi";
import { getProducts } from "../../api/productApi";

export default function ProductionForm({ setIsOpen, refresh }) {
  const [shifts, setShifts] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);

  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    in_date: "",
    shift_id: "",
    operator_id: "",
    product_id: "",
    target_quantity: "",
    remarks: "",
  });

  // IMPORTANT
  // material_name_id instead of material_id

  const [items, setItems] = useState([
    {
      material_owner: "",
      material_name_id: "",
      selected_material: "",
      customer_id: "",
      customer_name: "",
      quantity: "",
    },
  ]);

  useEffect(() => {
    loadData();
    loadProducts();
  }, []);

  const loadData = async () => {
    try {
      const shiftRes = await getShifts();

      const stockRes = await getProductionMaterials();

      const userRes = await getUsers();

      setShifts(shiftRes.data);

      setMaterials(stockRes.data);

      setUsers(userRes.data);
    } catch (err) {
      console.log(err);
    }
  };

  const loadProducts = async () => {
    try {
      const res = await getProducts();

      setProducts(res.data);
    } catch (err) {
      console.log(err);
    }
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

  const handleProductChange = (e) => {
    setFormData({
      ...formData,

      product_id: Number(e.target.value),
    });

    setErrors({
      ...errors,

      product_id: "",
    });
  };

  const handleItemChange = (index, field, value) => {
    const data = [...items];

    data[index][field] = value;

    setItems(data);

    setErrors({
      ...errors,

      [`${field}_${index}`]: "",
    });
  };

  const addItem = () => {
    setItems([
      ...items,
      {
        material_owner: "",
        material_name_id: "",
        selected_material: "",
        customer_id: "",
        customer_name: "",
        quantity: "",
      },
    ]);
  };

  const removeItem = (index) => {
    if (items.length === 1) return;

    setItems(items.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    let newErrors = {};

    if (!formData.in_date) newErrors.in_date = "Date is required";

    if (!formData.shift_id) newErrors.shift_id = "Shift is required";

    if (!formData.operator_id) newErrors.operator_id = "Operator is required";

    if (!formData.product_id) newErrors.product_id = "Product is required";

    if (!formData.target_quantity || Number(formData.target_quantity) <= 0) {
      newErrors.target_quantity = "Target quantity must be greater than 0";
    }

    items.forEach((item, index) => {
      if (!item.material_name_id) {
        newErrors[`material_${index}`] = "Material is required";
      }

      if (!item.quantity || Number(item.quantity) <= 0) {
        newErrors[`quantity_${index}`] = "Quantity must be greater than 0";
      }
    });

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const validationErrors = validateForm();

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);

      return;
    }

    // STOCK CHECK

    for (const item of items) {
      const stock = materials.find(
        (m) => m.material_name_id === Number(item.material_name_id),
      );

      if (stock) {
        if (Number(item.quantity) > Number(stock.current_balance)) {
          setError(
            `${stock.material_name} only has ${stock.current_balance} ${stock.unit} available`,
          );

          return;
        }
      }
    }

    try {
      await createProductionIn({
        ...formData,

        product_id: Number(formData.product_id),

        shift_id: Number(formData.shift_id),

        operator_id: Number(formData.operator_id),

        items: items.map((i) => ({
          material_name_id: Number(i.material_name_id),

          customer_id: i.customer_id || null,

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

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
      <div className="bg-white p-6 rounded-xl w-full max-w-2xl">
        <h2 className="text-2xl font-bold mb-4">Add Production In</h2>

        {error && (
          <div className="bg-red-100 text-red-700 p-2 rounded">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* DATE */}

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

          {/* SHIFT */}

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

          {/* OPERATOR */}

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

          {/* REMARK */}

          <input
            type="text"
            name="remarks"
            placeholder="Remarks"
            value={formData.remarks}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />

          {/* PRODUCT + TARGET */}

          <div className="flex gap-3">
            <div className="flex-1">
              <select
                value={formData.product_id}
                onChange={handleProductChange}
                className="w-full border p-2 rounded"
              >
                <option value="">Select Product</option>

                {products.map((p) => (
                  <option key={p.product_id} value={p.product_id}>
                    {p.product_name} - {p.size}
                  </option>
                ))}
              </select>

              {errors.product_id && (
                <p className="text-red-600 text-sm">{errors.product_id}</p>
              )}
            </div>

            <div className="w-40">
              <input
                type="number"
                name="target_quantity"
                placeholder="Target Qty"
                value={formData.target_quantity}
                onChange={handleChange}
                className="w-full border p-2 rounded"
              />

              {errors.target_quantity && (
                <p className="text-red-600 text-sm">{errors.target_quantity}</p>
              )}
            </div>
          </div>

          <h3 className="font-bold">Materials</h3>

          {items.map((item, index) => (
            <div key={index} className="mb-3">
              <div className="flex gap-2">
                {/* OWNER SELECT */}

                <select
                  value={item.material_owner}
                  onChange={(e) =>
                    handleItemChange(index, "material_owner", e.target.value)
                  }
                  className="border p-2 w-36 rounded"
                >
                  <option value="">Select Type</option>

                  <option value="company">Company</option>

                  <option value="customer">Customer</option>
                </select>

                {/* MATERIAL SELECT */}

                <select
                  value={item.selected_material}
                  onChange={(e) => {
                    const data = JSON.parse(e.target.value);

                    const updated = [...items];

                    updated[index].selected_material = e.target.value;

                    updated[index].material_name_id = data.material_name_id;

                    updated[index].customer_id = data.customer_id || null;

                    updated[index].customer_name = data.customer_name || "";

                    setItems(updated);
                  }}
                  className="border p-2 flex-1 rounded"
                >
                  <option value="">Select Material</option>

                  {materials
                    .filter(
                      (m) =>
                        m.owner_type === item.material_owner &&
                        m.material_type_name !== "Label Type",
                    )
                    .map((m) => (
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

          <button
            type="button"
            onClick={addItem}
            className="bg-green-600 text-white px-3 py-1 rounded"
          >
            + Add Material
          </button>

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
