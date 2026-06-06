require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();

// middleware
app.use(cors());
app.use(express.json());

// routes
const materialRoutes = require("./routes/materialRoutes");

app.use("/api/materials", materialRoutes);

// test route
app.get("/", (req, res) => {
  res.json({ message: "Water Bottle API Running" });
});

// start server
const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
