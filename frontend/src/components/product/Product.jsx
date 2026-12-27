import { useEffect, useState } from "react";

import ProductForm from "../product/ProductForm";
import ProductTable from "../product/ProductTable";

import Pagination from "../../components/Pagination";

import { getProducts, deleteProduct } from "../../api/productApi";

export default function Product() {
  const [products, setProducts] = useState([]);

  const user = JSON.parse(localStorage.getItem("user"));

  const isAdmin = user?.role_id === 1;

  const [isOpen, setIsOpen] = useState(false);

  const [editingProduct, setEditingProduct] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const res = await getProducts();

      setProducts(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;

    try {
      await deleteProduct(id);

      setProducts((prev) => prev.filter((p) => p.product_id !== id));
    } catch (err) {
      console.log(err);
    }
  };

  const totalPages = Math.ceil(products.length / rowsPerPage);

  const currentProducts = products.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  return (
    <div className="pt-6">
      <div className="flex justify-between items-center mb-5">
        <h1 className="text-3xl font-bold">Products</h1>

        {isAdmin && (
          <button
            onClick={() => {
              setEditingProduct(null);
              setIsOpen(true);
            }}
            className="bg-blue-900 hover:bg-blue-800 text-white px-4 py-2 rounded-lg"
          >
            + Add Product
          </button>
        )}
      </div>

      <ProductTable
        products={currentProducts}
        handleDelete={handleDelete}
        setEditingProduct={setEditingProduct}
        setIsOpen={setIsOpen}
        isAdmin={isAdmin}
      />

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {isOpen && (
        <ProductForm
          setIsOpen={setIsOpen}
          setProducts={setProducts}
          editingProduct={editingProduct}
          setEditingProduct={setEditingProduct}
        />
      )}
    </div>
  );
}
