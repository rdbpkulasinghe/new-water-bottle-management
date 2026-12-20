import { useEffect, useState } from "react";

import {
  createDistribution,
  updateDistribution,
  getDistributions,
  getFinishedGoodsStock,
} from "../../api/distributionApi";

import { getBatchWiseStock } from "../../api/distributionApi";

import { getDistributionSettings } from "../../api/distributionSettingsApi";

import { Trash2 } from "lucide-react";
import Select from "react-select";

import PrintButton from "../../components/print/PrintButton";
import ThermalInvoice from "../../components/print/ThermalInvoice";
import "../../components/print/thermalPrint.css";

export default function DistributionForm({
  setIsOpen,
  setRecords,
  customers,
  products,
  editing,
}) {
  const [formData, setFormData] = useState({
    customer_id: "",
    distribution_date: "",
    book_invoice_no: "",
    payment_method: "Cash",
    remarks: "",
  });

  const [finishedGoods, setFinishedGoods] = useState([]);

  const [items, setItems] = useState([
    {
      stock_owner: "",
      stock_customer_id: "",
      filling_id: "",
      stock_size: "",
      product_id: "",
      selected_batches: [],
      quantity: "",
      unit_price: "",
    },
  ]);

  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [batchWiseStock, setBatchWiseStock] = useState([]);
  const [batchSelectionMode, setBatchSelectionMode] = useState("FIFO");

  const [isSaved, setIsSaved] = useState(false);
  const [printData, setPrintData] = useState(null);

  // =====================================
  // LOAD FINISHED GOODS STOCK
  // =====================================

  useEffect(() => {
    const loadFinishedGoods = async () => {
      try {
        const response = await getFinishedGoodsStock();
        console.log("FINISHED GOODS DATA:", response.data);
        const batchResponse = await getBatchWiseStock();
        setBatchWiseStock(batchResponse.data);

        const settingsResponse = await getDistributionSettings();
        setBatchSelectionMode(
          settingsResponse.data.batch_selection_mode || "FIFO",
        );
        setFinishedGoods(response.data);
      } catch (err) {
        console.log(err);
        setError("Failed to load finished goods stock");
      }
    };

    loadFinishedGoods();
  }, []);

  // =====================================
  // LOAD EDIT DATA
  // =====================================

  useEffect(() => {
    if (editing && finishedGoods.length > 0) {
      console.log("EDITING ITEMS DATA:", editing.items);
      setFormData({
        customer_id: editing.customer_id,
        distribution_date: editing.distribution_date?.split("T")[0] || "",
        book_invoice_no: editing.book_invoice_no || "",
        remarks: editing.remarks || "",
      });

      setItems(
        editing.items.map((item) => {
          const owner =
            item.owner_type ||
            (item.filling_id
              ? "FILLING"
              : item.customer_id
                ? "CUSTOMER"
                : "COMPANY");

          const matchingStock = finishedGoods.find((stock) => {
            return (
              String(stock.product_id) === String(item.product_id) &&
              (owner === "COMPANY"
                ? stock.customer_id == null && stock.filling_id == null
                : owner === "CUSTOMER"
                  ? String(stock.customer_id) === String(item.customer_id)
                  : String(stock.filling_id) === String(item.filling_id))
            );
          });

          return {
            stock_owner: owner,
            stock_customer_id: item.customer_id || "",
            filling_id: item.filling_id || "",
            stock_size: item.size || matchingStock?.size || "",
            product_id: item.product_id || "",

            allocations: item.allocations || [],

            selected_batches: (item.allocations || []).map((allocation) => {
              const batch = batchWiseStock.find(
                (b) => String(b.stock_id) === String(allocation.stock_id),
              );

              return {
                stock_id: allocation.stock_id,
                batch_number: allocation.batch_number,
                current_balance: batch?.current_balance || 0,
                quantity: Number(allocation.quantity) || "",
              };
            }),

            quantity: Number(item.quantity) || "",
            unit_price: item.unit_price || "",
          };
        }),
      );
    }
  }, [editing, finishedGoods, batchWiseStock]);
  // =====================================
  // INPUT CHANGE
  // =====================================

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // =====================================
  // ITEM CHANGE
  // =====================================

  const handleItemChange = (index, field, value) => {
    const data = [...items];
    const updated = { ...data[index] };

    if (field === "selected_batches") {
      updated.selected_batches = (value || []).map((batch) => {
        const previousBatch = updated.selected_batches.find(
          (b) => String(b.stock_id) === String(batch.value ?? batch.stock_id),
        );

        return {
          stock_id: batch.value ?? batch.stock_id,
          batch_number: batch.label ?? batch.batch_number,
          current_balance: batch.current_balance,
          quantity: batch.quantity ?? previousBatch?.quantity ?? "",
        };
      });
    } else {
      updated[field] = value;
    }

    data[index] = updated;

    // =====================================
    // OWNER CHANGE
    // =====================================

    if (field === "stock_owner") {
      data[index].stock_customer_id = "";
      data[index].filling_id = "";
      data[index].stock_size = "";
      data[index].product_id = "";
      data[index].quantity = "";
      data[index].selected_batches = [];
    }

    // =====================================
    // FILLING CHANGE
    // AUTO SIZE / PRODUCT / QUANTITY
    // =====================================

    if (field === "filling_id") {
      data[index].stock_size = "";
      data[index].product_id = "";
      data[index].stock_customer_id = "";
      data[index].quantity = "";
      data[index].selected_batches = [];

      if (value) {
        const fillingStock = finishedGoods.filter(
          (stock) =>
            stock.filling_id != null &&
            String(stock.filling_id) === String(value) &&
            Number(stock.current_balance || 0) > 0,
        );

        if (fillingStock.length > 0) {
          const selectedStock = fillingStock[0];

          data[index].filling_id = selectedStock.filling_id;
          data[index].stock_size = selectedStock.size || "";
          data[index].product_id = selectedStock.product_id || "";
          data[index].stock_customer_id = selectedStock.customer_id || "";

          // ONLY FILLING -> AUTO QUANTITY
          data[index].quantity = selectedStock.current_balance || "";
        }
      }
    }

    // =====================================
    // SIZE CHANGE
    // =====================================

    if (field === "stock_size") {
      data[index].product_id = "";
      data[index].stock_customer_id = "";

      // Do not auto quantity for company/customer
      data[index].quantity = "";
      data[index].selected_batches = [];

      // ONLY FILLING
      if (
        data[index].stock_owner === "FILLING" &&
        data[index].filling_id &&
        value
      ) {
        const selectedStock = finishedGoods.find(
          (stock) =>
            stock.filling_id != null &&
            String(stock.filling_id) === String(data[index].filling_id) &&
            String(stock.size) === String(value) &&
            Number(stock.current_balance || 0) > 0,
        );

        if (selectedStock) {
          data[index].product_id = selectedStock.product_id || "";

          data[index].stock_customer_id = selectedStock.customer_id || "";

          data[index].quantity = selectedStock.current_balance || "";
        }
      }
    }

    // =====================================
    // PRODUCT CHANGE
    // =====================================

    if (field === "product_id") {
      data[index].selected_batches = [];

      const selected = finishedGoods.find((p) => {
        const sameProduct = String(p.product_id) === String(value);

        const sameSize = String(p.size) === String(data[index].stock_size);

        const hasStock = Number(p.current_balance || 0) > 0;

        // COMPANY
        if (data[index].stock_owner === "COMPANY") {
          return (
            sameProduct &&
            sameSize &&
            p.filling_id == null &&
            p.customer_id == null &&
            hasStock
          );
        }

        // CUSTOMER
        if (data[index].stock_owner === "CUSTOMER") {
          return (
            sameProduct &&
            sameSize &&
            p.filling_id == null &&
            p.customer_id != null &&
            hasStock
          );
        }

        // FILLING
        if (data[index].stock_owner === "FILLING") {
          return (
            sameProduct &&
            sameSize &&
            p.filling_id != null &&
            String(p.filling_id) === String(data[index].filling_id) &&
            hasStock
          );
        }

        return false;
      });

      if (selected) {
        data[index].stock_customer_id = selected.customer_id || "";

        // ONLY FILLING -> AUTO QUANTITY
        if (selected.filling_id != null) {
          data[index].filling_id = selected.filling_id;

          data[index].quantity = selected.current_balance || "";
        }
      }
    }

    // SAME PRODUCT + SIZE MUST HAVE SAME PRICE
    if (field === "unit_price") {
      const currentItem = data[index];

      const sameProductItems = data.filter(
        (item, i) =>
          i !== index &&
          String(item.product_id) === String(currentItem.product_id) &&
          String(item.stock_size) === String(currentItem.stock_size) &&
          item.unit_price !== "",
      );

      const enteredPrice = Math.round(Number(value) * 100);

      const priceMismatch = sameProductItems.some(
        (item) => Math.round(Number(item.unit_price) * 100) !== enteredPrice,
      );

      if (priceMismatch) {
        setErrors((prev) => ({
          ...prev,
          [`price_${index}`]:
            "Same Product and Size must have the same Unit Price in one invoice.",
        }));
        return;
      }
    }

    setItems(data);

    setErrors((prev) => {
      const newErrors = { ...prev };

      delete newErrors[`${field}_${index}`];

      return newErrors;
    });
  };

  // =====================================
  // ADD ROW
  // =====================================

  const addRow = () => {
    setItems([
      ...items,
      {
        stock_owner: "",
        stock_customer_id: "",
        filling_id: "",
        stock_size: "",
        product_id: "",
        selected_batches: [],
        quantity: "",
        unit_price: "",
      },
    ]);
  };

  // =====================================
  // REMOVE ROW
  // =====================================

  const removeRow = (index) => {
    if (items.length === 1) return;

    const data = [...items];

    data.splice(index, 1);

    setItems(data);
  };

  // =====================================
  // VALIDATE
  // =====================================

  const validateForm = () => {
    let e = {};

    if (!formData.customer_id) {
      e.customer_id = "Customer required";
    }

    if (!formData.distribution_date) {
      e.distribution_date = "Date required";
    }

    // CHECK SAME PRODUCT + SIZE PRICE
    const priceMap = new Map();

    items.forEach((item, i) => {
      if (!item.product_id || !item.stock_size || item.unit_price === "") {
        return;
      }

      const key = `${item.product_id}_${item.stock_size}`;

      const price = Math.round(Number(item.unit_price) * 100);

      if (priceMap.has(key) && priceMap.get(key) !== price) {
        e[`price_${i}`] =
          "Same Product and Size must have the same Unit Price.";
      } else {
        priceMap.set(key, price);
      }
    });

    items.forEach((item, i) => {
      if (!item.stock_owner) {
        e[`owner_${i}`] = "Stock owner required";
      }

      if (item.stock_owner === "FILLING" && !item.filling_id) {
        e[`filling_${i}`] = "Filling required";
      }

      if (!item.product_id) {
        e[`product_${i}`] = "Product required";
      }
      if (
        batchSelectionMode === "MANUAL" &&
        (!item.selected_batches || item.selected_batches.length === 0)
      ) {
        e[`batch_${i}`] = "At least one batch is required";
      }

      if (batchSelectionMode === "MANUAL") {
        item.selected_batches?.forEach((batch, batchIndex) => {
          if (!batch.quantity || Number(batch.quantity) <= 0) {
            e[`batch_quantity_${i}_${batchIndex}`] =
              `Quantity required for batch ${batch.batch_number}`;
          }

          if (Number(batch.quantity) > Number(batch.current_balance)) {
            e[`batch_quantity_${i}_${batchIndex}`] =
              `Quantity exceeds available balance for ${batch.batch_number}`;
          }
        });
      }

      if (
        batchSelectionMode !== "MANUAL" &&
        (!item.quantity || Number(item.quantity) <= 0)
      ) {
        e[`quantity_${i}`] = "Quantity required";
      }

      if (!item.unit_price) {
        e[`price_${i}`] = "Price required";
      }
    });

    return e;
  };

  // =====================================
  // SUBMIT
  // =====================================

  const handleSubmit = async (e) => {
    if (isSaved) return;
    e.preventDefault();

    setError("");

    const validation = validateForm();

    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    try {
      const data = {
        ...formData,

        customer_id: Number(formData.customer_id),

        items: items.map((item) => ({
          product_id: Number(item.product_id),

          batch_number: null,

          allocations:
            batchSelectionMode === "MANUAL"
              ? item.selected_batches.map((batch) => ({
                  stock_id: Number(batch.stock_id),
                  batch_number: batch.batch_number,
                  quantity: Number(batch.quantity),
                }))
              : item.allocations || [],

          customer_id:
            item.stock_owner === "CUSTOMER"
              ? Number(item.stock_customer_id)
              : null,

          filling_id: item.stock_owner === "FILLING" ? item.filling_id : null,

          quantity:
            batchSelectionMode === "MANUAL"
              ? item.selected_batches.reduce(
                  (total, batch) => total + Number(batch.quantity || 0),
                  0,
                )
              : Number(item.quantity),

          unit_price: Number(item.unit_price),
        })),
      };

      console.log("DISTRIBUTION PAYLOAD:", data);

      let saveResponse;

      if (editing) {
        saveResponse = await updateDistribution(editing.distribution_id, data);
      } else {
        saveResponse = await createDistribution(data);
      }

      // GET UPDATED DISTRIBUTIONS
      const response = await getDistributions();

      setRecords(response.data);

      // GET SAVED DISTRIBUTION ID
      const savedDistributionId =
        editing?.distribution_id || saveResponse.data?.distribution_id;

      // FIND SAVED DISTRIBUTION
      const savedRecord = response.data.find(
        (r) => String(r.distribution_id) === String(savedDistributionId),
      );

      if (!savedRecord) {
        throw new Error("Saved distribution not found");
      }

      // PREPARE INVOICE USING SAVED DATA
      setPrintData({
        invoiceNo:
          savedRecord.invoice_number || savedRecord.book_invoice_no || "",

        created_at: savedRecord.created_at,

        customer: savedRecord.customer_name || "",

        items: savedRecord.items.map((item) => ({
          name: item.product_name || "Product",
          size: item.size || "",
          quantity: Number(item.quantity) || 0,
          unit_price: Number(item.unit_price) || 0,
        })),

        total: Number(savedRecord.total) || 0,
      });

      setIsSaved(true);

      // Modal eka close karanna epa
      // setIsOpen(false) remove karanna
    } catch (err) {
      console.log(err);

      setError(err.response?.data?.message || "Server Error");
    }
  };

  // =====================================
  // TOTAL CALCULATIONS
  // =====================================

  const grandTotal = items.reduce((total, item) => {
    const quantity =
      batchSelectionMode === "MANUAL"
        ? item.selected_batches.reduce(
            (sum, batch) => sum + Number(batch.quantity || 0),
            0,
          )
        : Number(item.quantity) || 0;

    const unitPrice = Number(item.unit_price) || 0;

    return total + quantity * unitPrice;
  }, 0);

  // =====================================
  // RETURN
  // =====================================

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-5xl max-h-[95vh] overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* HEADER */}

        <div className="sticky top-0 z-10 border-b bg-white px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-800">
                {editing ? "Edit Distribution" : "Add Distribution"}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Add customer, invoice and finished goods details
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg px-3 py-2 text-xl text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            >
              ✕
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {/* ERROR */}

          {error && (
            <div className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              <span className="font-semibold">Error:</span>

              {error}
            </div>
          )}

          {/* DISTRIBUTION DETAILS */}

          <div className="mb-7 rounded-xl border border-gray-200 bg-gray-50 p-5">
            <div className="mb-4">
              <h3 className="font-semibold text-gray-800">
                Distribution Details
              </h3>

              <p className="text-sm text-gray-500">
                Select the customer and enter distribution information
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {/* CUSTOMER */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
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
                          String(option.value) === String(formData.customer_id),
                      ) || null
                  }
                  onChange={(selected) => {
                    setFormData((prev) => ({
                      ...prev,
                      customer_id: selected ? selected.value : "",
                    }));
                  }}
                  placeholder="Search customer..."
                  isSearchable
                  isClearable
                />

                {errors.customer_id && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.customer_id}
                  </p>
                )}
              </div>

              {/* DATE */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Distribution Date <span className="text-red-500">*</span>
                </label>

                <input
                  type="date"
                  name="distribution_date"
                  value={formData.distribution_date}
                  onChange={handleChange}
                  className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${
                    errors.distribution_date
                      ? "border-red-400"
                      : "border-gray-300"
                  }`}
                />

                {errors.distribution_date && (
                  <p className="mt-1 text-xs text-red-500">
                    {errors.distribution_date}
                  </p>
                )}
              </div>

              {/* BOOK INVOICE */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Book Invoice No
                </label>

                <input
                  type="text"
                  name="book_invoice_no"
                  value={formData.book_invoice_no}
                  onChange={handleChange}
                  placeholder="e.g. INV-001"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          </div>

          {/* ITEMS HEADER */}

          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">
                Distribution Items
              </h3>

              <p className="text-sm text-gray-500">
                Select stock owner, filling, size and product
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
              {items.length} {items.length === 1 ? "Item" : "Items"}
            </span>
          </div>

          {/* ITEMS */}

          <div className="space-y-4">
            {items.map((item, index) => {
              const ownerProducts = finishedGoods.filter((stock) => {
                const isSavedProduct =
                  editing &&
                  String(stock.product_id) === String(item.product_id) &&
                  String(stock.size) === String(item.stock_size) &&
                  (item.stock_owner === "COMPANY"
                    ? stock.filling_id == null && stock.customer_id == null
                    : item.stock_owner === "CUSTOMER"
                      ? stock.filling_id == null &&
                        String(stock.customer_id) ===
                          String(item.stock_customer_id)
                      : item.stock_owner === "FILLING"
                        ? String(stock.filling_id) === String(item.filling_id)
                        : false);

                const hasStock = Number(stock.current_balance || 0) > 0;

                if (item.stock_owner === "COMPANY") {
                  return (
                    stock.filling_id == null &&
                    stock.customer_id == null &&
                    (hasStock || isSavedProduct)
                  );
                }

                if (item.stock_owner === "CUSTOMER") {
                  return (
                    stock.filling_id == null &&
                    stock.customer_id != null &&
                    (hasStock || isSavedProduct)
                  );
                }

                if (item.stock_owner === "FILLING") {
                  return (
                    stock.filling_id != null && (hasStock || isSavedProduct)
                  );
                }

                return false;
              });

              // FILLING PRODUCTS

              const fillingProducts =
                item.stock_owner === "FILLING" && item.filling_id
                  ? ownerProducts.filter(
                      (stock) =>
                        String(stock.filling_id) === String(item.filling_id),
                    )
                  : ownerProducts;

              // AVAILABLE SIZES

              const availableSizes = [
                ...new Set(
                  fillingProducts.map((stock) => stock.size).filter(Boolean),
                ),
              ];

              // AVAILABLE PRODUCTS

              const availableProducts = [
                ...new Map(
                  fillingProducts
                    .filter(
                      (stock) =>
                        String(stock.size) === String(item.stock_size) &&
                        Number(stock.current_balance || 0) > 0,
                    )
                    .map((stock) => [String(stock.product_id), stock]),
                ).values(),
              ];

              // AVAILABLE FILLING IDS

              const availableFillingIds = [
                ...new Map(
                  ownerProducts
                    .filter(
                      (stock) =>
                        stock.filling_id != null &&
                        Number(stock.current_balance || 0) > 0,
                    )
                    .map((stock) => [stock.filling_id, stock.filling_id]),
                ).values(),
              ];
              // AVAILABLE BATCHES
              const availableBatches = batchWiseStock.filter((stock) => {
                if (
                  String(stock.product_id) !== String(item.product_id) ||
                  Number(stock.current_balance || 0) <= 0
                ) {
                  return false;
                }

                if (item.stock_owner === "COMPANY") {
                  return stock.stock_type === "COMPANY";
                }

                if (item.stock_owner === "CUSTOMER") {
                  return (
                    stock.stock_type === "CUSTOMER" &&
                    String(stock.customer_id) === String(item.stock_customer_id)
                  );
                }

                if (item.stock_owner === "FILLING") {
                  return (
                    stock.stock_type === "FILLING" &&
                    String(stock.filling_id) === String(item.filling_id)
                  );
                }

                return false;
              });

              return (
                <div
                  key={index}
                  className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-gray-300"
                >
                  {/* ITEM HEADER */}

                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                        {index + 1}
                      </div>

                      <div>
                        <h4 className="font-semibold text-gray-800">
                          Product Item
                        </h4>

                        <p className="text-xs text-gray-500">
                          Select stock and quantity
                        </p>
                      </div>
                    </div>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow(index)}
                        className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                      >
                        <Trash2 size={16} />
                        Remove
                      </button>
                    )}
                  </div>

                  {/* ROW 1 */}

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* OWNER */}

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Stock Owner <span className="text-red-500">*</span>
                      </label>

                      <select
                        value={item.stock_owner}
                        onChange={(e) =>
                          handleItemChange(index, "stock_owner", e.target.value)
                        }
                        className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${
                          errors[`owner_${index}`]
                            ? "border-red-400"
                            : "border-gray-300"
                        }`}
                      >
                        <option value="">Select stock owner</option>

                        <option value="COMPANY">Company</option>

                        <option value="CUSTOMER">Customer</option>

                        <option value="FILLING">Filling</option>
                      </select>

                      {errors[`owner_${index}`] && (
                        <p className="mt-1 text-xs text-red-500">
                          {errors[`owner_${index}`]}
                        </p>
                      )}
                    </div>

                    {/* FILLING ID */}

                    {item.stock_owner === "FILLING" && (
                      <div>
                        <label className="mb-1.5 block text-sm font-medium text-gray-700">
                          Filling ID <span className="text-red-500">*</span>
                        </label>

                        <select
                          value={item.filling_id}
                          onChange={(e) =>
                            handleItemChange(
                              index,
                              "filling_id",
                              e.target.value,
                            )
                          }
                          className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${
                            errors[`filling_${index}`]
                              ? "border-red-400"
                              : "border-gray-300"
                          }`}
                        >
                          <option value="">Select filling</option>

                          {availableFillingIds.map((fillingId) => (
                            <option key={fillingId} value={fillingId}>
                              {fillingId}
                            </option>
                          ))}
                        </select>

                        {errors[`filling_${index}`] && (
                          <p className="mt-1 text-xs text-red-500">
                            {errors[`filling_${index}`]}
                          </p>
                        )}
                      </div>
                    )}

                    {/* SIZE */}

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Size
                      </label>

                      <select
                        value={item.stock_size}
                        onChange={(e) =>
                          handleItemChange(index, "stock_size", e.target.value)
                        }
                        disabled={
                          !item.stock_owner || item.stock_owner === "FILLING"
                        }
                        className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="">Select size</option>

                        {availableSizes.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>

                      {item.stock_owner === "FILLING" && item.stock_size && (
                        <p className="mt-1 text-xs text-green-600">
                          Automatically selected from Filling ID
                        </p>
                      )}
                    </div>
                  </div>

                  {/* PRODUCT */}

                  <div className="mt-4">
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Product <span className="text-red-500">*</span>
                    </label>

                    <Select
                      options={availableProducts.map((p) => ({
                        value: p.product_id,

                        label:
                          p.filling_id != null
                            ? `${p.product_name} (F) | ${p.size} | ${p.filling_id}`
                            : `${p.product_name} | ${p.size} | ${p.owner_name}`,

                        product: p,
                      }))}
                      value={
                        availableProducts
                          .map((p) => ({
                            value: p.product_id,

                            label:
                              p.filling_id != null
                                ? `${p.product_name} (F) | ${p.size} | ${p.filling_id}`
                                : `${p.product_name} | ${p.size} | ${p.owner_name}`,

                            product: p,
                          }))
                          .find(
                            (option) =>
                              String(option.value) === String(item.product_id),
                          ) || null
                      }
                      onChange={(selected) => {
                        const selectedStock = selected?.product;

                        const data = [...items];

                        data[index].product_id =
                          selectedStock?.product_id || "";
                        data[index].selected_batches = [];

                        data[index].stock_customer_id =
                          selectedStock?.customer_id || "";

                        // FIND SAME PRODUCT + SIZE IN OTHER ROWS
                        const existingItem = data.find(
                          (otherItem, i) =>
                            i !== index &&
                            String(otherItem.product_id) ===
                              String(selectedStock?.product_id) &&
                            String(otherItem.stock_size) ===
                              String(selectedStock?.size) &&
                            otherItem.unit_price !== "",
                        );

                        // AUTO-FILL EXISTING UNIT PRICE
                        if (existingItem) {
                          data[index].unit_price = existingItem.unit_price;
                        }

                        // ONLY FILLING -> AUTO QUANTITY
                        if (selectedStock?.filling_id != null) {
                          data[index].filling_id = selectedStock.filling_id;

                          data[index].quantity =
                            selectedStock.current_balance || "";
                        }

                        setItems(data);
                      }}
                      placeholder={
                        !item.stock_owner
                          ? "Select stock owner first..."
                          : item.stock_owner === "FILLING" && !item.filling_id
                            ? "Select filling first..."
                            : item.stock_owner === "FILLING" && item.filling_id
                              ? "Automatically selected"
                              : !item.stock_size
                                ? "Select size first..."
                                : "Search product..."
                      }
                      isSearchable
                      isClearable={item.stock_owner !== "FILLING"}
                      isDisabled={
                        !item.stock_owner || item.stock_owner === "FILLING"
                      }
                      className="text-sm"
                      classNamePrefix="product-select"
                      noOptionsMessage={() => "No products available"}
                    />

                    {item.stock_owner === "FILLING" && item.product_id && (
                      <p className="mt-1 text-xs text-green-600">
                        Automatically selected from Filling ID
                      </p>
                    )}

                    {errors[`product_${index}`] && (
                      <p className="mt-1 text-xs text-red-500">
                        {errors[`product_${index}`]}
                      </p>
                    )}
                  </div>

                  {/* BATCH NUMBER */}

                  <div className="mt-4">
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Batch Number
                      {batchSelectionMode === "MANUAL" && (
                        <span className="text-red-500"> *</span>
                      )}
                    </label>

                    {batchSelectionMode === "MANUAL" ? (
                      <Select
                        isMulti
                        options={availableBatches.map((batch) => ({
                          value: batch.stock_id,
                          label: batch.batch_number,
                          current_balance: batch.current_balance,
                        }))}
                        value={item.selected_batches.map((batch) => ({
                          value: batch.stock_id,
                          label: batch.batch_number,
                          current_balance: batch.current_balance,
                        }))}
                        onChange={(selected) =>
                          handleItemChange(
                            index,
                            "selected_batches",
                            selected || [],
                          )
                        }
                        placeholder="Select batches..."
                        isSearchable
                        isClearable
                        isDisabled={!item.product_id}
                      />
                    ) : (
                      <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm text-blue-700">
                        Automatic FIFO — System will select the oldest available
                        batch.
                      </p>
                    )}

                    {errors[`batch_${index}`] && (
                      <p className="mt-1 text-xs text-red-500">
                        {errors[`batch_${index}`]}
                      </p>
                    )}
                  </div>

                  {/* QUANTITY + PRICE */}

                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* QUANTITY */}

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Batch Quantities <span className="text-red-500">*</span>
                      </label>

                      {item.selected_batches.length > 0 ? (
                        <div className="space-y-3">
                          {item.selected_batches.map((batch, batchIndex) => (
                            <div
                              key={batch.stock_id}
                              className="rounded-lg border border-gray-200 p-3"
                            >
                              <p className="mb-2 text-sm font-medium text-gray-700">
                                {batch.batch_number}
                                <span className="ml-2 text-xs text-gray-500">
                                  Available: {batch.current_balance}
                                </span>
                              </p>

                              <input
                                type="number"
                                min="1"
                                max={batch.current_balance}
                                placeholder="Enter quantity"
                                value={batch.quantity}
                                onChange={(e) => {
                                  const updatedBatches =
                                    item.selected_batches.map((b, i) =>
                                      i === batchIndex
                                        ? { ...b, quantity: e.target.value }
                                        : b,
                                    );

                                  handleItemChange(
                                    index,
                                    "selected_batches",
                                    updatedBatches,
                                  );
                                }}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm"
                              />
                              {errors[
                                `batch_quantity_${index}_${batchIndex}`
                              ] && (
                                <p className="mt-1 text-xs text-red-500">
                                  {
                                    errors[
                                      `batch_quantity_${index}_${batchIndex}`
                                    ]
                                  }
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500">
                          Select batches to enter quantities.
                        </p>
                      )}
                    </div>

                    {/* PRICE */}

                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-gray-700">
                        Unit Price <span className="text-red-500">*</span>
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Enter unit price"
                        value={item.unit_price}
                        onChange={(e) =>
                          handleItemChange(index, "unit_price", e.target.value)
                        }
                        className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 ${
                          errors[`price_${index}`]
                            ? "border-red-400"
                            : "border-gray-300"
                        }`}
                      />

                      {errors[`price_${index}`] && (
                        <p className="mt-1 text-xs text-red-500">
                          {errors[`price_${index}`]}
                        </p>
                      )}
                    </div>
                    {/* ITEM TOTAL */}

                    <div className="mt-4 flex justify-between items-center rounded-lg bg-blue-50 border border-blue-200 px-4 py-3">
                      <span className="text-sm font-medium text-gray-700">
                        Item Total
                      </span>

                      <span className="text-lg font-bold text-blue-700">
                        Rs.{" "}
                        {(
                          (batchSelectionMode === "MANUAL"
                            ? item.selected_batches.reduce(
                                (total, batch) =>
                                  total + Number(batch.quantity || 0),
                                0,
                              )
                            : Number(item.quantity) || 0) *
                          (Number(item.unit_price) || 0)
                        ).toLocaleString("en-LK", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ADD PRODUCT */}

          <button
            type="button"
            onClick={addRow}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50 py-3 text-sm font-semibold text-blue-700 transition hover:border-blue-500 hover:bg-blue-100"
          >
            <span className="text-lg">+</span>
            Add Another Product
          </button>

          {/* GRAND TOTAL */}

          <div className="mt-6 rounded-xl border-2 border-green-200 bg-green-50 p-5">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-gray-800">Grand Total</h3>

                <p className="text-sm text-gray-500">
                  Total of all distribution items
                </p>
              </div>

              <span className="text-2xl font-bold text-green-700">
                Rs.{" "}
                {grandTotal.toLocaleString("en-LK", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          </div>

          <div className="mt-6">
            <label className="block text-sm font-medium mb-1">
              Payment Method
            </label>

            <select
              name="payment_method"
              value={formData.payment_method}
              onChange={handleChange}
              className="w-full border rounded-lg px-3 py-2"
            >
              <option value="Cash">Cash</option>
              <option value="Cheque">Cheque</option>
              <option value="Bank">Bank</option>
            </select>
          </div>

          {/* REMARKS */}

          <div className="mt-6">
            <label className="mb-1.5 block text-sm font-medium text-gray-700">
              Remarks
            </label>

            <textarea
              name="remarks"
              value={formData.remarks}
              onChange={handleChange}
              rows={3}
              placeholder="Enter any additional notes..."
              className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {/* FOOTER */}

          {/* FOOTER */}

          <div className="mt-7 flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg border border-gray-300 bg-white px-6 py-2.5 text-sm font-medium text-gray-700"
            >
              Close
            </button>

            <div className="flex gap-3">
              {/* PRINT BUTTON */}

              <PrintButton disabled={!isSaved || !printData} />

              {printData && <ThermalInvoice {...printData} />}

              {/* SAVE BUTTON */}

              <button
                type="submit"
                disabled={isSaved}
                className={`rounded-lg px-7 py-2.5 text-sm font-semibold text-white ${
                  isSaved
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-blue-600 hover:bg-blue-700"
                }`}
              >
                {isSaved
                  ? "✓ Saved"
                  : editing
                    ? "Update Distribution"
                    : "Save Distribution"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
