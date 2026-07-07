const express = require("express");
const router = express.Router();
const db = require("../config/db");


router.get("/", async (req, res) => {
  try {

    const [rows] = await db.query(
      "SELECT * FROM roles"
    );

    res.json(rows);

  } catch (err) {

    console.log(err);

    res.status(500).json({
      message: "Database error"
    });

  }
});


module.exports = router;