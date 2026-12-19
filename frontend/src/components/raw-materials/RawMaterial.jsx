import { useEffect, useState } from "react";
import Select from "react-select";

import { getMaterials, deleteMaterial } from "../../api/materialApi";
import { getSuppliers } from "../../api/supplierApi";
import { getCustomers } from "../../api/customerApi";

import MaterialTable from "./MaterialTable";
import MaterialForm from "./MaterialForm";

import Pagination from "../Pagination";

export default function RawMaterial() {
  const [materials, setMaterials] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [customers, setCustomers] = useState([]);

  const [isOpen, setIsOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);

  const rowsPerPage = 10;

  // Filters
  const [ownerFilter, setOwnerFilter] = useState("all");
  const [customerFilter, setCustomerFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [sizeFilter, setSizeFilter] = useState("");

  const loadMaterials = async () => {
    try {
      const res = await getMaterials();
      setMaterials(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const loadSuppliers = async () => {
    try {
      const res = await getSuppliers();
      setSuppliers(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  const loadCustomers = async () => {
    try {
      const res = await getCustomers();
      setCustomers(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    loadMaterials();
    loadSuppliers();
    loadCustomers();
  }, []);

  const handleDelete = async (id) => {
    try {
      await deleteMaterial(id);
      loadMaterials();
    } catch (err) {
      console.log(err);
    }
  };

  // Get unique types
  const materialTypes = [
    ...new Map(
      materials.map((m) => [
        m.material_type_id,
        {
          id: m.material_type_id,
          name: m.material_type_name,
        },
      ]),
    ).values(),
  ];

  // Get unique sizes
  // Get unique sizes based on selected type
  const filteredMaterialSizes = [
    ...new Map(
      materials
        .filter(
          (m) =>
            !typeFilter || String(m.material_type_id) === String(typeFilter),
        )
        .map((m) => [
          m.material_size_id,
          {
            id: m.material_size_id,
            name: m.size_name,
          },
        ]),
    ).values(),
  ];

  // Filter materials
  const filteredMaterials = materials.filter((m) => {
    // Owner filter
    if (ownerFilter === "company" && m.owner_type !== "company") {
      return false;
    }

    if (ownerFilter === "customer" && m.owner_type !== "customer") {
      return false;
    }

    // Customer filter
    if (
      ownerFilter === "customer" &&
      customerFilter &&
      String(m.customer_id) !== String(customerFilter)
    ) {
      return false;
    }

    // Type filter
    if (typeFilter && String(m.material_type_id) !== String(typeFilter)) {
      return false;
    }

    // Size filter
    if (sizeFilter && String(m.material_size_id) !== String(sizeFilter)) {
      return false;
    }

    return true;
  });

  const totalPages = Math.ceil(filteredMaterials.length / rowsPerPage);

  const currentMaterials = filteredMaterials.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  // Reset page when filters change
  const handleFilterChange = (setter, value) => {
    setter(value);
    setCurrentPage(1);
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex justify-between mb-4">
        <h2 className="text-2xl font-bold">Raw Materials</h2>

        <button
          onClick={() => {
            setEditingMaterial(null);
            setIsOpen(true);
          }}
          className="
            bg-blue-900
            text-white
            px-4 py-2
            rounded-xl
          "
        >
          Add Material
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl shadow mb-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Owner */}
          <div>
            <label className="block text-sm font-medium mb-1">Owner</label>

            <select
              value={ownerFilter}
              onChange={(e) => {
                const value = e.target.value;

                handleFilterChange(setOwnerFilter, value);

                // Clear customer when switching away
                if (value !== "customer") {
                  setCustomerFilter("");
                }
              }}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="all">All</option>
              <option value="company">Company</option>
              <option value="customer">Customer</option>
            </select>
          </div>

          {/* Customer */}
          {ownerFilter === "customer" && (
            <div>
              <label className="block text-sm font-medium mb-1">
                Customer <span className="text-red-500">*</span>
              </label>

              <Select
                options={customers.map((c) => ({
                  value: c.customer_id,
                  label: c.customer_name,
                }))}
                value={
                  customers
                    .map((c) => ({
                      value: c.customer_id,
                      label: c.customer_name,
                    }))
                    .find(
                      (option) =>
                        String(option.value) === String(customerFilter),
                    ) || null
                }
                onChange={(selected) => {
                  handleFilterChange(
                    setCustomerFilter,
                    selected ? selected.value : "",
                  );
                }}
                placeholder="Search customer..."
                isSearchable
                isClearable
                noOptionsMessage={() => "No customers found"}
              />
            </div>
          )}

          {/* Type */}
          <div>
            <label className="block text-sm font-medium mb-1">Type</label>

            <select
              value={typeFilter}
              onChange={(e) => {
                const value = e.target.value;
                handleFilterChange(setTypeFilter, value);
                setSizeFilter("");
              }}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">All Types</option>

              {materialTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>

          {/* Size */}
          <div>
            <label className="block text-sm font-medium mb-1">Size</label>

            <select
              value={sizeFilter}
              onChange={(e) =>
                handleFilterChange(setSizeFilter, e.target.value)
              }
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="">All Sizes</option>

              {filteredMaterialSizes.map((size) => (
                <option key={size.id} value={size.id}>
                  {size.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Clear Filters */}
        <div className="flex justify-end mt-4">
          <button
            onClick={() => {
              setOwnerFilter("all");
              setCustomerFilter("");
              setTypeFilter("");
              setSizeFilter("");
              setCurrentPage(1);
            }}
            className="px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Table */}
      <MaterialTable
        materials={currentMaterials}
        onEdit={(m) => {
          setEditingMaterial(m);
          setIsOpen(true);
        }}
        onDelete={handleDelete}
      />

      {/* Pagination */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {/* Form */}
      {isOpen && (
        <MaterialForm
          setIsOpen={setIsOpen}
          editingMaterial={editingMaterial}
          setEditingMaterial={setEditingMaterial}
          refresh={loadMaterials}
          suppliers={suppliers}
        />
      )}
    </div>
  );
}
