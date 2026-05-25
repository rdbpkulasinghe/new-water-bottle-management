import { useState } from "react";
import MainLayout from "../layouts/MainLayout";
import FinishedGoodsForm from "../components/finished-goods/FinishedGoodsForm";

export default function FinishedGoods() {
  const [products, setProducts] = useState([
    {
      id: 1,
      productName: "Bottle Type A",
      batch: "B001",
      quantity: 600,
      productionDate: "2026-05-22",
      status: "Available",
    },
  ]);

  const [isOpen, setIsOpen] = useState(false);

  const [search, setSearch] = useState("");

  const [editingProduct, setEditingProduct] = useState(null);

  const handleDelete = (id) => {
    const filtered = products.filter((product) => product.id !== id);

    setProducts(filtered);
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setIsOpen(true);
  };

  const filteredProducts = products.filter((product) =>
    product.productName.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <MainLayout>
      <div>
        {/* Header */}

        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Finished Goods</h1>

          <button
            onClick={() => setIsOpen(true)}
            className="bg-blue-900 text-white px-5 py-3 rounded-xl"
          >
            Add Product
          </button>
        </div>

        {/* Summary Cards */}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          <div className="bg-white p-5 rounded-2xl shadow-sm">
            <h2 className="text-gray-500">Total Products</h2>

            <p className="text-3xl font-bold mt-2">{products.length}</p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm">
            <h2 className="text-gray-500">Available Stock</h2>

            <p className="text-3xl font-bold mt-2">
              {products.reduce(
                (total, item) => total + Number(item.quantity),
                0,
              )}
            </p>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm">
            <h2 className="text-gray-500">Low Stock Items</h2>

            <p className="text-3xl font-bold mt-2">
              {products.filter((item) => item.quantity < 100).length}
            </p>
          </div>
        </div>

        {/* Search */}

        <div className="mb-5">
          <input
            type="text"
            placeholder="Search products..."
            className="w-full md:w-80 border p-3 rounded-xl"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Table */}

        <div className="bg-white rounded-2xl shadow-sm p-5 overflow-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left p-3">Product</th>

                <th className="text-left p-3">Batch</th>

                <th className="text-left p-3">Quantity</th>

                <th className="text-left p-3">Production Date</th>

                <th className="text-left p-3">Status</th>

                <th className="text-left p-3">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.map((product) => (
                <tr key={product.id} className="border-b">
                  <td className="p-3">{product.productName}</td>

                  <td className="p-3">{product.batch}</td>

                  <td className="p-3">{product.quantity}</td>

                  <td className="p-3">{product.productionDate}</td>

                  <td className="p-3">
                    <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm">
                      {product.status}
                    </span>
                  </td>

                  <td className="p-3 flex gap-2">
                    <button
                      onClick={() => handleEdit(product)}
                      className="bg-yellow-400 px-3 py-1 rounded-lg"
                    >
                      Edit
                    </button>

                    <button
                      onClick={() => handleDelete(product.id)}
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
      </div>

      {isOpen && (
        <FinishedGoodsForm
          setIsOpen={setIsOpen}
          products={products}
          setProducts={setProducts}
          editingProduct={editingProduct}
          setEditingProduct={setEditingProduct}
        />
      )}
    </MainLayout>
  );
}
