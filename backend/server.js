const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

// MIDDLEWARE

// Allow frontend access (React on localhost:3000)
app.use(
  cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true,
  }),
);

// Parse JSON body
app.use(express.json());

// ROUTES

const materialRoutes = require("./routes/materialRoutes");
const productionRoutes = require("./routes/productionRoutes");
// Base route
app.get("/", (req, res) => {
  res.send("Backend API is running 🚀");
});

// Materials API
app.use("/api/materials", materialRoutes);

app.use("/api/production", productionRoutes);

// ERROR HANDLING

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// START SERVER

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} 🚀`);
});
