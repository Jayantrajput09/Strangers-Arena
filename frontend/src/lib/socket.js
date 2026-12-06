import { io } from "socket.io-client";
import { getToken } from "./api";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

let socket = null;

export function connectSocket() {
  const token = getToken();
  if (!token) return null;
  if (socket?.connected) return socket;

  socket = io(SOCKET_URL, {
    auth: { token },
    transports: ["websocket", "polling"],
    autoConnect: true,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  socket.on("connect", () => console.log("🔌 Socket connected"));
  socket.on("disconnect", (reason) =>
    console.log("🔌 Socket disconnected:", reason),
  );
  socket.on("connect_error", (e) =>
    console.warn("Socket connect error:", e.message),
  );

  return socket;
}

export function getSocket() {
  if (socket?.connected) return socket;
  return connectSocket();
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}