import React from "react";

const LorryLoadingForm = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl">

        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold">Lorry Loading</h2>

          <button
            onClick={onClose}
            className="text-gray-500 hover:text-red-600 text-2xl"
          >
            ×
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          <div>
            <label className="block text-sm font-medium mb-1">
              Select Lorry
            </label>
            <select className="w-full border rounded-lg p-2">
              <option value="">Select Lorry</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Select Product
            </label>
            <select className="w-full border rounded-lg p-2">
              <option value="">Select Product</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Select Batch
            </label>
            <select className="w-full border rounded-lg p-2">
              <option value="">Select Batch</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Available Main Stock
            </label>
            <input
              type="number"
              readOnly
              value=""
              placeholder="Available quantity"
              className="w-full border rounded-lg p-2 bg-gray-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Loading Quantity
            </label>
            <input
              type="number"
              min="1"
              placeholder="Enter quantity"
              className="w-full border rounded-lg p-2"
            />
          </div>

        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 border rounded-lg"
          >
            Cancel
          </button>

          <button
            type="button"
            className="px-4 py-2 bg-blue-900 text-white rounded-lg"
          >
            Save Loading
          </button>
        </div>

      </div>
    </div>
  );
};

export default LorryLoadingForm;