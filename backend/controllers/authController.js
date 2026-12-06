const bcrypt = require("bcryptjs");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");
const {
  validateEmail,
  validatePassword,
  validateUsername,
} = require("../utils/validate");

/* ---------- Register ---------- */
async function registerUser(req, res) {
  try {
    const { name, email, username, password } = req.body || {};

    const trimmedName = String(name || "").trim();
    const trimmedEmail = String(email || "").trim().toLowerCase();
    const trimmedUsername = String(username || "").trim().toLowerCase();

    if (trimmedName.length < 2)
      return res.status(400).json({ error: "Please enter your full name." });
    if (!validateEmail(trimmedEmail))
      return res.status(400).json({ error: "Enter a valid email address." });

    const uErr = validateUsername(trimmedUsername);
    if (uErr) return res.status(400).json({ error: uErr });

    const pErr = validatePassword(password);
    if (pErr) return res.status(400).json({ error: pErr });

    const dupe = await User.findOne({
      $or: [{ email: trimmedEmail }, { username: trimmedUsername }],
    });
    if (dupe) {
      return res.status(409).json({
        error:
          dupe.email === trimmedEmail
            ? "An account with this email already exists."
            : "That username is already taken.",
      });
    }

    /* 🔑 HASH the password — never store plaintext */
    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: trimmedName,
      username: trimmedUsername,
      email: trimmedEmail,
      passwordHash,           // ← IMPORTANT: passwordHash, not password
    });

    const token = authMiddleware.signToken(user._id);
    return res.json({ token, user: user.toPublic() });
  } catch (err) {
    console.error("Register error:", err.message);
    return res.status(500).json({ error: err.message || "Registration failed." });
  }
}

/* ---------- Login ---------- */
async function loginUser(req, res) {
  try {
    const { email, password } = req.body || {};
    const trimmedEmail = String(email || "").trim().toLowerCase();

    if (!trimmedEmail || !password)
      return res
        .status(400)
        .json({ error: "Email and password are required." });

    const user = await User.findOne({ email: trimmedEmail });
    if (!user)
      return res.status(401).json({ error: "Incorrect email or password." });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok)
      return res.status(401).json({ error: "Incorrect email or password." });

    user.isOnline = true;
    user.lastSeenAt = new Date();
    await user.save();

    const token = authMiddleware.signToken(user._id);
    return res.json({ token, user: user.toPublic() });
  } catch (err) {
    console.error("Login error:", err.message);
    return res.status(500).json({ error: err.message || "Login failed." });
  }
}

/* ---------- Me ---------- */
async function getMe(req, res) {
  return res.json({ user: req.user.toPublic() });
}

/* ---------- Logout ---------- */
async function logout(req, res) {
  try {
    req.user.isOnline = false;
    req.user.lastSeenAt = new Date();
    await req.user.save();
  } catch {}
  return res.json({ ok: true });
}

/* ---------- Heartbeat ---------- */
async function heartbeat(req, res) {
  try {
    req.user.lastSeenAt = new Date();
    await req.user.save();
    return res.json({ ok: true });
  } catch {
    return res.status(500).json({ error: "Heartbeat failed." });
  }
}

module.exports = { registerUser, loginUser, getMe, logout, heartbeat };