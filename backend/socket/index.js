const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL?.split(",") || "http://localhost:5173",
      credentials: true,
    },
  });

  /* Auth handshake */
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace("Bearer ", "");
      if (!token) return next(new Error("No token"));

      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.sub);
      if (!user) return next(new Error("Invalid token"));

      socket.userId = String(user._id);
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.userId;
    socket.join(`user:${userId}`);
    console.log(`🔌 ${userId} connected`);

    await User.updateOne(
      { _id: userId },
      { isOnline: true, lastSeenAt: new Date() },
    );
    io.emit("presence:update", { userId, isOnline: true });

    socket.on("conversation:join", (id) => {
      if (id) socket.join(`conv:${id}`);
    });
    socket.on("conversation:leave", (id) => {
      if (id) socket.leave(`conv:${id}`);
    });
    socket.on("typing", ({ conversationId, isTyping }) => {
      if (!conversationId) return;
      socket.to(`conv:${conversationId}`).emit("typing", {
        conversationId,
        userId,
        isTyping,
      });
    });
    socket.on("presence:set", async ({ isOnline }) => {
      await User.updateOne(
        { _id: userId },
        { isOnline: Boolean(isOnline), lastSeenAt: new Date() },
      );
      io.emit("presence:update", { userId, isOnline: Boolean(isOnline) });
    });

    socket.on("disconnect", async () => {
      console.log(`🔌 ${userId} disconnected`);
      await User.updateOne(
        { _id: userId },
        { isOnline: false, lastSeenAt: new Date() },
      );
      io.emit("presence:update", { userId, isOnline: false });
    });
  });

  return io;
}

module.exports = { initSocket };