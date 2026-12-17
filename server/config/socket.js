
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const initializeSocket = (io) => {
    // Authenticate socket connection
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;

            if (!token) {
                return next(new Error("Authentication required."));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            const user = await User.findById(decoded.userId)
                .select("_id enrollmentNumber role accountStatus");

            if (!user || user.accountStatus !== "active") {
                return next(new Error("Account is not active."));
            }

            socket.user = {
                id: user._id.toString(),
                enrollmentNumber: user.enrollmentNumber,
                role: user.role
            };

            next();
        } catch (error) {
            next(new Error("Invalid or expired authentication token."));
        }
    });

    io.on("connection", (socket) => {
        console.log(`User connected: ${socket.user.id}`);

        // Join personal room
        socket.join(socket.user.id);

        socket.on("disconnect", () => {
            console.log(`User disconnected: ${socket.user.id}`);
        });
    });

    return io;
};

export default initializeSocket;
