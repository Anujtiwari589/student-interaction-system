
import { io } from "socket.io-client";

let socket = null;

export const connectSocket = (token) => {
    if (!token) {
        console.error("Socket connection requires authentication.");
        return null;
    }

    if (socket?.connected) {
        return socket;
    }

    if (socket) {
        socket.disconnect();
    }

    socket = io(
        import.meta.env.VITE_SOCKET_URL || "http://localhost:5000",
        {
            auth: {
                token
            },
            transports: ["websocket", "polling"],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000
        }
    );

    socket.on("connect", () => {
        console.log("VibeMeta Socket Connected:", socket.id);
    });

    socket.on("connect_error", (error) => {
        console.error("Socket Connection Error:", error.message);
    });

    socket.on("disconnect", (reason) => {
        console.log("Socket Disconnected:", reason);
    });

    return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};
