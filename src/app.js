const express = require("express");
const pool = require("./config/db");
const bcrypt = require("bcrypt");
const authRoutes = require("./routes/authRoutes");
const auth = require("./middleware/auth");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();

app.use(express.json());

app.use("/api", authRoutes);

app.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT NOW() AS server_time");
    res.json(rows);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

app.get("/users", async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM users");
    res.json(rows);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

app.post("/registration", async (req, res) => {
  try {

    const { email, first_name, last_name, password } = req.body;

    if (!email || !first_name || !last_name || !password) {
      return res.status(400).json({
        message: "Semua field wajib diisi"
      });
    }

    const [existing] = await pool.query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        message: "Email sudah terdaftar"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `
      INSERT INTO users
      (email, first_name, last_name, password)
      VALUES (?, ?, ?, ?)
      `,
      [email, first_name, last_name, hashedPassword]
    );

    await pool.query(
      `
      INSERT INTO balances
      (user_id, balance)
      VALUES (?, 0)
      `,
      [result.insertId]
    );

    res.json({
      status: 0,
      message: "Registrasi berhasil"
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const [users] = await pool.query(
      "SELECT * FROM users WHERE email = ?",
      [email]
    );

    if (users.length === 0) {
      return res.status(400).json({
        message: "Email tidak ditemukan"
      });
    }

    const user = users[0];

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: "Password salah"
      });
    }


    const token = jwt.sign(
      {
        id: user.id,
        email: user.email
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d"
      }
    );

    res.json({
      status: 0,
      message: "Login berhasil",
      token
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});
app.get("/profile", auth, async (req, res) => {
  try {

    const [users] = await pool.query(
      `
      SELECT
      id,
      email,
      first_name,
      last_name,
      profile_image
      FROM users
      WHERE id = ?
      `,
      [req.user.id]
    );

    res.json({
      status: 0,
      data: users[0]
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

app.get("/services", auth, async (req, res) => {
  try {

    const [rows] = await pool.query(
      "SELECT * FROM services"
    );

    res.json({
      status: 0,
      data: rows
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

app.get("/banner", async (req, res) => {
  try {

    const [rows] = await pool.query(
      "SELECT * FROM banners"
    );

    res.json({
      status: 0,
      data: rows
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

app.get("/balance", auth, async (req, res) => {
  try {

    const [rows] = await pool.query(
      `
      SELECT balance
      FROM balances
      WHERE user_id = ?
      `,
      [req.user.id]
    );

    res.json({
      status: 0,
      data: rows[0]
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

app.post("/topup", auth, async (req, res) => {
  try {

    const { top_up_amount } = req.body;

    if (!top_up_amount || top_up_amount <= 0) {
      return res.status(400).json({
        message: "Nominal top up harus lebih dari 0"
      });
    }

    await pool.query(
      `
      UPDATE balances
      SET balance = balance + ?
      WHERE user_id = ?
      `,
      [top_up_amount, req.user.id]
    );

    const [rows] = await pool.query(
      `
      SELECT balance
      FROM balances
      WHERE user_id = ?
      `,
      [req.user.id]
    );

    res.json({
      status: 0,
      message: "Top up berhasil",
      data: rows[0]
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

app.post("/transaction", auth, async (req, res) => {
  try {
    const { service_code } = req.body;

    const [services] = await pool.query(
      `
      SELECT *
      FROM services
      WHERE service_code = ?
      `,
      [service_code]
    );

    if (services.length === 0) {
      return res.status(404).json({
        message: "Service tidak ditemukan"
      });
    }

    const service = services[0];

    const [balances] = await pool.query(
      `
      SELECT *
      FROM balances
      WHERE user_id = ?
      `,
      [req.user.id]
    );

    if (balances.length === 0) {
      return res.status(404).json({
        message: "Data saldo tidak ditemukan"
      });
    }

    const balance = balances[0];

    if (balance.balance < service.service_tariff) {
      return res.status(400).json({
        message: "Saldo tidak cukup"
      });
    }

    await pool.query(
      `
      UPDATE balances
      SET balance = balance - ?
      WHERE user_id = ?
      `,
      [service.service_tariff, req.user.id]
    );

    const invoice = "INV-" + Date.now();

    await pool.query(
      `
      INSERT INTO transactions
      (
        invoice_number,
        user_id,
        transaction_type,
        description,
        total_amount
      )
      VALUES (?, ?, ?, ?, ?)
      `,
      [
        invoice,
        req.user.id,
        "PAYMENT",
        service.service_name,
        service.service_tariff
      ]
    );

    res.json({
      status: 0,
      message: "Transaksi berhasil",
      invoice_number: invoice
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

app.get("/transaction/history", auth, async (req, res) => {
  try {

    const [rows] = await pool.query(
      `
      SELECT *
      FROM transactions
      WHERE user_id = ?
      ORDER BY created_on DESC
      `,
      [req.user.id]
    );

    res.json({
      status: 0,
      data: rows
    });

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Server running on ${process.env.PORT}`);
});