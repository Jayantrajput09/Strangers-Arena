const express = require("express");

const {
  registerUser,
  loginUser,
  getMe,
  logout,
  heartbeat,
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", authMiddleware, getMe);
router.post("/logout", authMiddleware, logout);
router.post("/heartbeat", authMiddleware, heartbeat);

module.exports = router;