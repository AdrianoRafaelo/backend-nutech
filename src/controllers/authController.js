const pool = require("../config/db");
const bcrypt = require("bcrypt");

exports.register = async (req, res) => {
  try {
    const { email, first_name, last_name, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    await pool.query(
      `
      INSERT INTO users
      (email, first_name, last_name, password)
      VALUES (?, ?, ?, ?)
      `,
      [email, first_name, last_name, hashedPassword]
    );

    res.json({
      status: 0,
      message: "Registrasi berhasil",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};