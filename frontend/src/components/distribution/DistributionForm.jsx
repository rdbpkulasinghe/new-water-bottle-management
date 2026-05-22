import { useState } from "react";

export default function DistributionForm({
  setIsOpen,
  deliveries,
  setDeliveries,
  editingDelivery,
  setEditingDelivery,
}) {
  const [formData, setFormData] = useState(
    editingDelivery || {
      shopName: "",
      product: "",
      quantity: "",
      price: "",
      date: "",
    },
  );

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (editingDelivery) {
      const updated = deliveries.map((delivery) =>
        delivery.id === editingDelivery.id
          ? {
              ...formData,
              id: editingDelivery.id,
            }
          : delivery,
      );

      setDeliveries(updated);

      setEditingDelivery(null);
    } else {
      const newDelivery = {
        id: Date.now(),
        ...formData,
      };

      setDeliveries([...deliveries, newDelivery]);
    }

    setIsOpen(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50">
      <div className="bg-white w-full max-w-lg rounded-2xl p-6">
        <h2 className="text-2xl font-bold mb-6">
          {editingDelivery ? "Edit Delivery" : "Add Delivery"}
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            name="shopName"
            placeholder="Shop Name"
            className="w-full border p-3 rounded-xl"
            value={formData.shopName}
            onChange={handleChange}
          />

          <input
            type="text"
            name="product"
            placeholder="Product"
            className="w-full border p-3 rounded-xl"
            value={formData.product}
            onChange={handleChange}
          />

          <input
            type="number"
            name="quantity"
            placeholder="Quantity"
            className="w-full border p-3 rounded-xl"
            value={formData.quantity}
            onChange={handleChange}
          />

          <input
            type="number"
            name="price"
            placeholder="Price"
            className="w-full border p-3 rounded-xl"
            value={formData.price}
            onChange={handleChange}
          />

          <input
            type="date"
            name="date"
            className="w-full border p-3 rounded-xl"
            value={formData.date}
            onChange={handleChange}
          />

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="bg-gray-300 px-5 py-2 rounded-xl"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="bg-blue-900 text-white px-5 py-2 rounded-xl"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
