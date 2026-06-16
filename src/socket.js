import { io } from "socket.io-client";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000";

const socket = io(BACKEND_URL, {
  withCredentials: true,
  transports: ["websocket", "polling"],
});

socket.on("connect_error", (err) => {
  console.warn("Socket.IO connection error:", err.message);
});

socket.on("error", (err) => {
  console.warn("Socket.IO error:", err?.message || err);
});

export default socket;
