const db = require("../config/db");
const bcrypt = require("bcrypt");

exports.register = async (req, res) => {
  const { name, password } = req.body;

  if (!name || !password) {
    return res.status(400).json({ message: "Name and password required" });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const sql = "INSERT INTO users (name, password, role) VALUES (?, ?, ?)";
  db.query(sql, [name, hashedPassword, "student"], (err) => {
    if (err) return res.status(500).json(err);
    return res.json({ message: "User registered successfully" });
  });
};

exports.login = (req, res) => {
  res.json({ message: "Login OK" });
};
