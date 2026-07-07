import { useEffect, useState } from "react";
import { getUsers } from "../../api/userApi";
import { getShifts } from "../../api/shiftApi";
import { getRawMaterialStock } from "../../api/rawMaterialStockApi";
import { createProductionIn } from "../../api/productionApi";
import { getProducts } from "../../api/productApi";

export default function ProductionForm({ setIsOpen, refresh }) {
  const [shifts, setShifts] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);

  const [formData, setFormData] = useState({
    in_date: "",
    shift_id: "",
    operator_id: "",
    product_id: "",
    target_quantity: "",
    remarks: "",
  });

  const [items, setItems] = useState([{ material_id: "", quantity: "" }]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const shiftRes = await getShifts();
      const stockRes = await getRawMaterialStock();
      const userRes = await getUsers();

      setShifts(shiftRes.data);
      setMaterials(stockRes.data);
      setUsers(userRes.data);
    } catch (err) {
      console.log("Load error:", err);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const res = await getProducts();
      setProducts(res.data); // IMPORTANT (.data)
    } catch (error) {
      console.log(error);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const addItem = () => {
    setItems([...items, { material_id: "", quantity: "" }]);
  };

  const removeItem = (index) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.in_date) {
      window.alert("Please select date");
      return;
    }

    if (!formData.shift_id) {
      window.alert("Please select shift");
      return;
    }

    if (!formData.operator_id) {
      window.alert("Please select operator");
      return;
    }

    if (!formData.product_id) {
      window.alert("Please select product");
      return;
    }

    if (!formData.target_quantity || Number(formData.target_quantity) <= 0) {
      window.alert("Please enter target quantity");
      return;
    }

    for (const item of items) {
      if (!item.material_id) {
        window.alert("Please select material");
        return;
      }

      if (!item.quantity || Number(item.quantity) <= 0) {
        window.alert("Please enter material quantity");
        return;
      }
    }

    // 🔥 ADD THIS HERE (BEFORE API CALL)
    for (const item of items) {
      const stock = materials.find(
        (m) => m.material_id === Number(item.material_id),
      );

      if (!stock) continue;

      const requestedQty = Number(item.quantity);
      const availableQty = Number(stock.current_balance);

      if (requestedQty > availableQty) {
        alert(
          `${stock.material_name} only has ${availableQty} ${stock.unit} in stock`,
        );
        return;
      }
    }

    try {
      await createProductionIn({
        ...formData,

        product_id: Number(formData.product_id), // ✅ FIXED

        shift_id: Number(formData.shift_id),
        operator_id: Number(formData.operator_id),

        items: items.map((i) => ({
          material_id: Number(i.material_id),
          quantity: Number(i.quantity),
        })),
      });

      alert("Production Saved");

      refresh();
      setIsOpen(false);
    } catch (err) {
      console.log(err);
      alert(err.response?.data?.message || "Error");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
      <div className="bg-white p-6 rounded-xl w-full max-w-2xl">
        <h2 className="text-2xl font-bold mb-4">Add Production In</h2>

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* DATE */}
          <input
            type="date"
            name="in_date"
            value={formData.in_date}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />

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

          {/* OPERATOR (FIXED) */}
          <select
            name="operator_id"
            value={formData.operator_id}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          >
            <option value="">Select Operator</option>

            {users
              .filter((u) => u.role_id === 3)
              .map((u) => (
                <option key={u.user_id} value={u.user_id}>
                  {u.username}
                </option>
              ))}
          </select>

          {/* REMARKS */}
          <input
            type="text"
            name="remarks"
            placeholder="Remarks"
            value={formData.remarks}
            onChange={handleChange}
            className="w-full border p-2 rounded"
          />

          {/* DAILY PRODUCTION TARGET */}
          <h3 className="font-semibold mt-3">Daily Production Target</h3>

          <div className="flex gap-2">
            {/* product */}
            <select
              name="product_id"
              value={formData.product_id}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  product_id: Number(e.target.value),
                })
              }
              className="w-full border p-2 rounded"
            >
              <option value="">Select Product</option>

              {products.map((p) => (
                <option key={p.product_id} value={p.product_id}>
                  {p.product_name} - {p.size}
                </option>
              ))}
            </select>
            {/* Target Quantity */}
            <input
              type="number"
              name="target_quantity"
              placeholder="Target Qty"
              value={formData.target_quantity}
              onChange={handleChange}
              className="border p-2 rounded w-36"
              min="0"
            />
          </div>

          {/* MATERIALS */}
          <h3 className="font-bold mt-3">Materials</h3>

          {items.map((item, index) => (
            <div key={index} className="flex gap-2 mb-2">
              {/* MATERIAL */}
              <select
                value={item.material_id}
                onChange={(e) =>
                  handleItemChange(index, "material_id", e.target.value)
                }
                className="border p-2 flex-1"
              >
                <option value="">Material</option>
                {materials.map((m) => (
                  <option key={m.material_id} value={m.material_id}>
                    {m.material_name} ({m.current_balance} {m.unit})
                  </option>
                ))}
              </select>

              {/* QTY */}
              <input
                type="number"
                placeholder="Qty"
                value={item.quantity}
                onChange={(e) =>
                  handleItemChange(index, "quantity", e.target.value)
                }
                className="border p-2 w-24"
              />

              {/* REMOVE */}
              <button
                type="button"
                onClick={() => removeItem(index)}
                className="bg-red-500 text-white px-3"
              >
                X
              </button>
            </div>
          ))}

          {/* ADD BUTTON */}
          <button
            type="button"
            onClick={addItem}
            className="bg-green-600 text-white px-3 py-1 rounded"
          >
            + Add Material
          </button>

          {/* BUTTONS */}
          <div className="flex justify-end gap-3 mt-4">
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
