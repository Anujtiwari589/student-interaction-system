
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import { createServer } from "http";
import { Server } from "socket.io";

// Database
import connectDB from "./config/db.js";

// Socket
import initializeSocket from "./config/socket.js";

// Routes
import authRoutes from "./routes/authRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import postRoutes from "./routes/postRoutes.js";
import connectionRoutes from "./routes/connectionRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";

dotenv.config();

const app = express();

const httpServer = createServer(app);

// Socket.IO Configuration
const io = new Server(httpServer, {
    cors: {
        origin: "http://localhost:5173",
        methods: ["GET", "POST"],
        credentials: true
    }
});

// Initialize Socket.IO
initializeSocket(io);

app.set("io", io);
global.io = io;

// Middlewares
app.use(cors());

app.use(express.json());

// Health Check
app.get("/", (req, res) => {
    return res.status(200).json({
        success: true,
        message: "Welcome to VibeMeta API"
    });
});

// Authentication Routes
app.use("/api/auth", authRoutes);

// Student Routes
app.use("/api/students", studentRoutes);

// Admin Routes
app.use("/api/admin", adminRoutes);

// Post Routes
app.use("/api/posts", postRoutes);

// Connection Routes
app.use("/api/connections", connectionRoutes);

// Messaging Routes
app.use("/api/messages", messageRoutes);

// Notification Routes
app.use("/api/notifications", notificationRoutes);

// Start Server
const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;

        httpServer.listen(PORT, () => {
            console.log(
                `VibeMeta server running on port ${PORT}`
            );
        });

    } catch (error) {
        console.error("Server startup failed:", error);
        process.exit(1);
    }
};

startServer();
