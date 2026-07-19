import { useEffect, useState } from "react";

import { getRawMaterialStock } from "../../api/rawMaterialStockApi";
import Pagination from "../Pagination";

export default function RawMaterialStock() {
  const [stocks, setStocks] = useState([]);

  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  const loadStocks = async () => {
    try {
      const res = await getRawMaterialStock();

      setStocks(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    loadStocks();
  }, []);

  const totalPages = Math.ceil(stocks.length / rowsPerPage);

  const currentStocks = stocks.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  return (
    <div className="bg-white p-6 rounded-2xl shadow">
      <h1 className="text-3xl font-bold mb-6">Raw Material Stock</h1>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-100 border-b">
              <th className="p-3 text-left">Material</th>

              <th className="p-3 text-left">Type</th>

              <th className="p-3 text-left">Size</th>

              <th className="p-3 text-left">Unit</th>

              <th className="p-3 text-center">Total In</th>

              <th className="p-3 text-center">Issued</th>

              <th className="p-3 text-center">Balance</th>
            </tr>
          </thead>

          <tbody>
            {stocks.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center p-6 text-gray-500">
                  No stock available
                </td>
              </tr>
            ) : (
              currentStocks.map((stock) => (
                <tr
                  key={stock.stock_id}
                  className="
                  border-b 
                  hover:bg-gray-50
                  "
                >
                  <td className="p-3">{stock.material_name}</td>

                  <td className="p-3">{stock.material_type_name}</td>

                  <td className="p-3">{stock.size_name}</td>

                  <td className="p-3">{stock.unit}</td>

                  <td
                    className="
                    p-3 
                    text-center 
                    text-green-600 
                    font-semibold
                  "
                  >
                    {stock.total_in_qty}
                  </td>

                  <td
                    className="
                    p-3 
                    text-center 
                    text-red-600 
                    font-semibold
                  "
                  >
                    {stock.total_issue_qty}
                  </td>

                  <td className="p-3 text-center">
                    <span
                      className={`
                        px-3 py-1 
                        rounded-full 
                        text-white

                        ${
                          stock.current_balance <= 1000
                            ? "bg-red-500"
                            : "bg-green-600"
                        }
                      `}
                    >
                      {stock.current_balance}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
