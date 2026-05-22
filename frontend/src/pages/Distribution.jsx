import { useState } from "react";
import MainLayout from "../layouts/MainLayout";
import DistributionForm from "../components/distribution/DistributionForm";

export default function Distribution() {
  const [deliveries, setDeliveries] = useState([
    {
      id: 1,
      shopName: "ABC Shop",
      product: "Bottle Type A",
      quantity: 100,
      price: 5000,
      date: "2026-05-21",
    },
  ]);

  const [isOpen, setIsOpen] = useState(false);

  const [search, setSearch] = useState("");

  const [editingDelivery, setEditingDelivery] = useState(null);

  const handleDelete = (id) => {
    const filtered = deliveries.filter((delivery) => delivery.id !== id);

    setDeliveries(filtered);
  };

  const handleEdit = (delivery) => {
    setEditingDelivery(delivery);
    setIsOpen(true);
  };

  const filteredDeliveries = deliveries.filter((delivery) =>
    delivery.shopName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <MainLayout>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Distribution Module</h1>

        <button
          onClick={() => setIsOpen(true)}
          className="bg-blue-900 text-white px-5 py-3 rounded-xl"
        >
          Add Delivery
        </button>
      </div>

      <div className="mb-5">
        <input
          type="text"
          placeholder="Search delivery..."
          className="w-full md:w-80 border p-3 rounded-xl"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-5 overflow-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th className="text-left p-3">Shop</th>
              <th className="text-left p-3">Product</th>
              <th className="text-left p-3">Quantity</th>
              <th className="text-left p-3">Price</th>
              <th className="text-left p-3">Date</th>
              <th className="text-left p-3">Actions</th>
            </tr>
          </thead>

          <tbody>
            {filteredDeliveries.map((delivery) => (
              <tr key={delivery.id} className="border-b">
                <td className="p-3">{delivery.shopName}</td>

                <td className="p-3">{delivery.product}</td>

                <td className="p-3">{delivery.quantity}</td>

                <td className="p-3">Rs. {delivery.price}</td>

                <td className="p-3">{delivery.date}</td>

                <td className="p-3 flex gap-2">
                  <button
                    onClick={() => handleEdit(delivery)}
                    className="bg-yellow-400 px-3 py-1 rounded-lg"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(delivery.id)}
                    className="bg-red-500 text-white px-3 py-1 rounded-lg"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isOpen && (
        <DistributionForm
          setIsOpen={setIsOpen}
          deliveries={deliveries}
          setDeliveries={setDeliveries}
          editingDelivery={editingDelivery}
          setEditingDelivery={setEditingDelivery}
        />
      )}
    </MainLayout>
  );
}
