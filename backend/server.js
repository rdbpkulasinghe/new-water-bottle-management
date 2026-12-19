const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

// MIDDLEWARE

// Allow frontend access (React on localhost:3000)
app.use(
  cors({
    //origin: "http://sisilmin.com",
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);
// Parse JSON body
app.use(express.json());

// ROUTES

const supplierRoutes = require("./routes/supplierRoutes");
const materialRoutes = require("./routes/RawMaterialRoutes");
const rawMaterialInRoutes = require("./routes/rawMaterialInRoutes");
const productionInRoutes = require("./routes/productionInRoutes");
const productionOutRoutes = require("./routes/productionOutRoutes");
const deliveryRoutes = require("./routes/deliveryRoutes");
const customerRoutes = require("./routes/customerRoutes");
const materialTypeRoutes = require("./routes/materialTypeRoutes");
const materialSizeRoutes = require("./routes/materialSizeRoutes");
const shiftRoutes = require("./routes/shiftRoutes");
const rawMaterialStockRoutes = require("./routes/rawMaterialStockRoutes");
const productionStatusRoutes = require("./routes/productionStatusRoutes");
const userRoutes = require("./routes/userRoutes");
const productRoutes = require("./routes/productRoutes");
const finishedGoodsStockRoutes = require("./routes/finishedGoodsStockRoutes");
const distributionRoutes = require("./routes/distributionRoutes");
const invoiceRoutes = require("./routes/invoiceRoutes");
const authRoutes = require("./routes/authRoutes");
const materialNamesRoutes = require("./routes/materialNamesRoutes");
const roleRoutes = require("./routes/roleRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const fillingRoutes = require("./routes/fillingRoutes");
const batchNumberSettingsRoutes = require("./routes/batchNumberSettingsRoutes");
const lorryRoutes = require("./routes/lorryRoutes");
const distributionSettingsRoutes = require("./routes/distributionSettingsRoutes");
const damageRoutes = require("./routes/damageRoutes");


// Base route
app.get("/", (req, res) => {
  res.send("Backend API is running 🚀");
});

// API

app.use("/api/suppliers", supplierRoutes);
app.use("/api/materials", materialRoutes);
app.use("/api/raw-material-in", rawMaterialInRoutes);
app.use("/api/production-in", productionInRoutes);
app.use("/api/production-out", productionOutRoutes);
app.use("/api/deliveries", deliveryRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/material-types", materialTypeRoutes);
app.use("/api/material-sizes", materialSizeRoutes);
app.use("/api/shifts", shiftRoutes);
app.use("/api/raw-material-stock", rawMaterialStockRoutes);
app.use("/api/production-status", productionStatusRoutes);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/finished-goods-stock", finishedGoodsStockRoutes);
app.use("/api/distribution", distributionRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/material-names", materialNamesRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/roles", roleRoutes);
app.use("/api/dashboard", require("./routes/dashboardRoutes"));
app.use("/api/payments", paymentRoutes);
app.use("/api/filling", fillingRoutes);
app.use("/api/batch-number-settings", batchNumberSettingsRoutes);
app.use("/api/lorries", lorryRoutes);
app.use("/api/distribution-settings", distributionSettingsRoutes);
app.use("/api/damage", (req, res, next) => {
  console.log("DAMAGE API HIT:", req.method, req.originalUrl);
  next();
});
app.use("/api/damage", damageRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// START SERVER

const PORT = process.env.PORT || 5001;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} 🚀`);
});
