const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
require("dotenv").config();

async function createUsers() {
  const db = mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: "jojo_water_bottle_management",
  });

  const users = [
    {
      username: "admin",
      email: "admin@gmail.com",
      role_id: 1,
      password: "admin1234",
    },
    {
      username: "operator",
      email: "operator@gmail.com",
      role_id: 2,
      password: "operator1234",
    },
    {
      username: "employee",
      email: "employee1@gmail.com",
      role_id: 3,
      password: "employee11234",
    },
    {
      username: "lorry_operator",
      email: "lorry_operator@gmail.com",
      role_id: 4,
      password: "lorry_operator1234",
    },
  ];

  try {
    for (const user of users) {
      const hashedPassword = await bcrypt.hash(user.password, 10);

      await db.promise().query(
        "UPDATE users SET password = ? WHERE email = ?",
        [hashedPassword, user.email]
      );
    }

    console.log("All four customer passwords updated successfully!");
  } catch (error) {
    console.error("Error:", error);
  } finally {
    db.end();
  }
}

createUsers();
