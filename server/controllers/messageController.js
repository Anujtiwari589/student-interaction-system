import createNotification from "../services/notificationService.js";
import mongoose from "mongoose";

import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Connection from "../models/Connection.js";
import Student from "../models/Student.js";

// Helper: Get safe student profile details
const getStudentMap = async (userIds) => {
    const uniqueIds = [
        ...new Set(userIds.filter(Boolean).map(id => id.toString()))
    ];

    const students = await Student.find({
        userId: { $in: uniqueIds }
    })
        .select("userId fullName profilePhoto")
        .lean();

    return new Map(
        students.map(student => [
            student.userId.toString(),
            {
                userId: student.userId,
                fullName: student.fullName,
                profilePhoto: student.profilePhoto
            }
        ])
    );
};

// CREATE OR GET CONVERSATION
export const createOrGetConversation = async (req, res) => {
    try {
        const { recipientId } = req.body;
        const currentUserId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(recipientId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid recipient ID."
            });
        }

        if (currentUserId.toString() === recipientId) {
            return res.status(400).json({
                success: false,
                message: "You cannot chat with yourself."
            });
        }

        const connection = await Connection.findOne({
            status: "accepted",
            $or: [
                {
                    requester: currentUserId,
                    recipient: recipientId
                },
                {
                    requester: recipientId,
                    recipient: currentUserId
                }
            ]
        });

        if (!connection) {
            return res.status(403).json({
                success: false,
                message: "You can only chat with accepted connections."
            });
        }

        let conversation = await Conversation.findOne({
            connection: connection._id
        });

        if (!conversation) {
            try {
                conversation = await Conversation.create({
                    participants: [currentUserId, recipientId],
                    connection: connection._id
                });
            } catch (error) {
                if (error.code === 11000) {
                    conversation = await Conversation.findOne({
                        connection: connection._id
                    });
                } else {
                    throw error;
                }
            }
        }

        return res.status(200).json({
            success: true,
            message: "Conversation ready.",
            conversation
        });
    } catch (error) {
        console.error("Create Conversation Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

// GET MY CONVERSATIONS
export const getMyConversations = async (req, res) => {
    try {
        const userId = req.user.id;

        const conversations = await Conversation.find({
            participants: userId
        })
            .populate("lastMessage", "content sender createdAt")
            .sort({ lastMessageAt: -1, updatedAt: -1 })
            .lean();

        const otherUserIds = conversations.flatMap(conversation =>
            conversation.participants
                .filter(id => id.toString() !== userId.toString())
        );

        const lastMessageSenderIds = conversations
            .map(conversation => conversation.lastMessage?.sender)
            .filter(Boolean);

        const studentMap = await getStudentMap([
            ...otherUserIds,
            ...lastMessageSenderIds
        ]);

        const safeConversations = conversations.map(conversation => {
            const otherUserId = conversation.participants.find(
                id => id.toString() !== userId.toString()
            );

            const lastMessage = conversation.lastMessage
                ? {
                    content: conversation.lastMessage.content,
                    createdAt: conversation.lastMessage.createdAt,
                    sender: studentMap.get(
                        conversation.lastMessage.sender.toString()
                    ) || null
                }
                : null;

            return {
                _id: conversation._id,
                participant: studentMap.get(
                    otherUserId?.toString()
                ) || null,
                lastMessage,
                lastMessageAt: conversation.lastMessageAt,
                createdAt: conversation.createdAt
            };
        });

        return res.status(200).json({
            success: true,
            conversations: safeConversations
        });
    } catch (error) {
        console.error("Get Conversations Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

// GET CONVERSATION MESSAGES
export const getConversationMessages = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const userId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID."
            });
        }

        const conversation = await Conversation.findOne({
            _id: conversationId,
            participants: userId
        });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found."
            });
        }

        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit, 10) || 20)
        );

        const [messages, totalMessages] = await Promise.all([
            Message.find({ conversation: conversationId })
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),

            Message.countDocuments({
                conversation: conversationId
            })
        ]);

        const studentMap = await getStudentMap(
            messages.map(message => message.sender)
        );

        const safeMessages = messages.map(message => ({
            _id: message._id,
            content: message.content,
            sender: studentMap.get(message.sender.toString()) || null,
            readBy: message.readBy,
            createdAt: message.createdAt
        })).reverse();

        return res.status(200).json({
            success: true,
            messages: safeMessages,
            pagination: {
                currentPage: page,
                limit,
                totalMessages,
                totalPages: Math.ceil(totalMessages / limit)
            }
        });
    } catch (error) {
        console.error("Get Messages Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};


// SEND MESSAGE
export const sendMessage = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const { content } = req.body;
        const userId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID."
            });
        }

        if (
            typeof content !== "string" ||
            !content.trim() ||
            content.trim().length > 2000
        ) {
            return res.status(400).json({
                success: false,
                message: "Message must contain 1 to 2000 characters."
            });
        }

        const conversation = await Conversation.findOne({
            _id: conversationId,
            participants: userId
        });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found."
            });
        }

        const message = await Message.create({
            conversation: conversationId,
            sender: userId,
            content: content.trim(),
            readBy: [{
                user: userId,
                readAt: new Date()
            }]
        });

        conversation.lastMessage = message._id;
        conversation.lastMessageAt = message.createdAt;

        await conversation.save();

        const studentMap = await getStudentMap([userId]);

        const safeMessage = {
            _id: message._id,
            content: message.content,
            sender: studentMap.get(userId.toString()) || null,
            readBy: message.readBy,
            createdAt: message.createdAt
        };

        // Find the recipient
        const recipientId = conversation.participants.find(
            participant => participant.toString() !== userId.toString()
        );

        // Emit real-time message to recipient
        const io = req.app.get("io");

        if (io && recipientId) {
            io.to(recipientId.toString()).emit("new_message", {
                conversationId: conversation._id.toString(),
                conversation: conversation._id.toString(),
                ...safeMessage
            });
        }

        // Create notification for recipient
if (recipientId) {
    await createNotification({
        recipient: recipientId,
        sender: userId,
        type: "new_message",
        message: "You received a new message.",
        relatedId: conversation._id
    });
}

        return res.status(201).json({
            success: true,
            message: "Message sent successfully.",
            data: safeMessage
        });

    } catch (error) {
        console.error("Send Message Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};


// MARK MESSAGES AS READ
export const markMessagesAsRead = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const userId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid conversation ID."
            });
        }

        const conversation = await Conversation.findOne({
            _id: conversationId,
            participants: userId
        });

        if (!conversation) {
            return res.status(404).json({
                success: false,
                message: "Conversation not found."
            });
        }

        // Find unread messages sent by the other participant
        const unreadMessages = await Message.find({
            conversation: conversationId,
            sender: { $ne: userId },
            "readBy.user": { $ne: userId }
        }).select("_id").lean();

        const readAt = new Date();

        const result = await Message.updateMany(
            {
                conversation: conversationId,
                sender: { $ne: userId },
                "readBy.user": { $ne: userId }
            },
            {
                $push: {
                    readBy: {
                        user: userId,
                        readAt
                    }
                }
            }
        );

        // Find the original sender
        const senderId = conversation.participants.find(
            participant => participant.toString() !== userId.toString()
        );

        // Emit read receipt to the original sender
        const io = req.app.get("io");

        if (io && senderId && unreadMessages.length > 0) {
            io.to(senderId.toString()).emit("messages_read", {
                conversationId: conversation._id.toString(),
                readerId: userId.toString(),
                messageIds: unreadMessages.map(message =>
                    message._id.toString()
                ),
                readAt
            });
        }

        return res.status(200).json({
            success: true,
            message: "Messages marked as read.",
            modifiedCount: result.modifiedCount
        });

    } catch (error) {
        console.error("Mark Messages Read Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};
