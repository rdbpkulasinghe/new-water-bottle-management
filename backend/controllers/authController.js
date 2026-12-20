const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

exports.login = async (req, res) => {
  console.log("LOGIN HIT");
  console.log("STEP 1");

  try {
    const { email, password } = req.body;

    const [results] = await db.query("SELECT * FROM users WHERE email = ?", [
      email,
    ]);

    console.log("STEP 2");

    if (results.length === 0) {
      return res.status(401).json({ message: "User not found" });
    }

    const user = results[0];


    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid password" });
    }

    const token = jwt.sign(
      { id: user.user_id, role: user.role_id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    return res.json({
      token,
      user: {
        id: user.user_id,
        username: user.username,
        role_id: user.role_id,
      },
    });
  } catch (err) {
    console.log("LOGIN ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
