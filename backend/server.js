require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const path = require("path");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/db");
const { initSocket } = require("./socket");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const followRoutes = require("./routes/followRoutes");
const challengeRoutes = require("./routes/challengeRoutes");
const messageRoutes = require("./routes/messageRoutes");

const app = express();
const server = http.createServer(app);

/* ---------- Core middleware ---------- */
app.use(
  cors({
    origin: process.env.CLIENT_URL?.split(",") || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

/* ---------- Rate limit auth ---------- */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  message: { error: "Too many attempts. Try again later." },
});

/* ---------- Static uploads ---------- */
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

/* ---------- Health ---------- */
app.get("/health", (_req, res) => res.json({ ok: true, ts: Date.now() }));

/* ---------- Root ---------- */
app.get("/", (_req, res) => {
  res.json({ success: true, message: "StrangerArena API is running" });
});

/* ---------- API routes ---------- */
app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/follows", followRoutes);
app.use("/api/challenges", challengeRoutes);
app.use("/api", messageRoutes); // /api/conversations/*

/* ---------- 404 ---------- */
app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

/* ---------- Error handler ---------- */
app.use((err, _req, res, _next) => {
  console.error("[error]", err);
  res.status(err.status || 500).json({ error: err.message || "Server error" });
});

/* ---------- Boot ---------- */
async function boot() {
  await connectDB();

  const io = initSocket(server);
  app.set("io", io);

  const PORT = process.env.PORT || 5000;
  server.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
}

boot().catch((err) => {
  console.error("❌ Boot failed:", err);
  process.exit(1);
});