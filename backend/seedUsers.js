const bcrypt = require("bcryptjs");
const db = require("./config/db"); // your mysql connection

async function seed() {
  const password = await bcrypt.hash("1234", 10);

  const users = [
    { username: "admin", email: "admin@gmail.com", role: "admin" },
    { username: "operator", email: "operator@gmail.com", role: "user" },
  ];

  users.forEach((u) => {
    db.query(
      "INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)",
      [u.username, u.email, password, u.role],
    );
  });

  console.log("Users seeded");
}

seed();
