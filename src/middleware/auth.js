const jwt = require("jsonwebtoken");

const auth = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    console.log("AUTH HEADER =", authHeader);

    if (!authHeader) {
      return res.status(401).json({
        message: "Token tidak ditemukan"
      });
    }

    const token = authHeader.split(" ")[1];

    console.log("TOKEN =", token);

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    console.log("DECODED =", decoded);

    req.user = decoded;

    next();

  } catch (error) {

    console.log(error);

    return res.status(401).json({
      message: error.message
    });
  }
};

module.exports = auth;