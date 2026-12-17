
import express from "express";

import protect from "../middleware/authMiddleware.js";

import {
    createOrGetConversation,
    getMyConversations,
    getConversationMessages,
    sendMessage,
    markMessagesAsRead
} from "../controllers/messageController.js";

const router = express.Router();

// All messaging routes require authentication
router.use(protect);

// Create or get one-to-one conversation
router.post("/conversation", createOrGetConversation);

// Get all my conversations
router.get("/conversations", getMyConversations);

// Get conversation messages
router.get("/:conversationId/messages", getConversationMessages);

// Send a message
router.post("/:conversationId/messages", sendMessage);

// Mark messages as read
router.patch("/:conversationId/read", markMessagesAsRead);

export default router;
