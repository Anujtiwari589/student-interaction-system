import createNotification from "../services/notificationService.js";
import mongoose from "mongoose";
import Connection from "../models/Connection.js";
import User from "../models/User.js";
import Student from "../models/Student.js";

// SEND CONNECTION REQUEST
export const sendConnectionRequest = async (req, res) => {
    try {
        const { recipientId } = req.body;
        const requesterId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(recipientId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid recipient ID."
            });
        }

        if (requesterId.toString() === recipientId) {
            return res.status(400).json({
                success: false,
                message: "You cannot send a request to yourself."
            });
        }

        const recipient = await User.findOne({
            _id: recipientId,
            role: "student",
            accountStatus: "active"
        });

        if (!recipient) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        const requester = await User.findById(requesterId);

        if (!requester || requester.role !== "student") {
            return res.status(403).json({
                success: false,
                message: "Only students can send requests."
            });
        }

        const existingConnection = await Connection.findOne({
            $or: [
                { requester: requesterId, recipient: recipientId },
                { requester: recipientId, recipient: requesterId }
            ]
        });

        if (existingConnection) {
            return res.status(400).json({
                success: false,
                message: "A connection request or connection already exists."
            });
        }

        const connection = await Connection.create({
            requester: requesterId,
            recipient: recipientId
        });
        await createNotification({
    recipient: recipientId,
    sender: requesterId,
    type: "connection_request",
    message: "You received a new connection request.",
    relatedId: connection._id
});

        return res.status(201).json({
            success: true,
            message: "Connection request sent successfully.",
            connection
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Connection request already exists."
            });
        }

        console.error("Send Connection Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

// ACCEPT OR REJECT REQUEST
export const respondToConnectionRequest = async (req, res) => {
    try {
        const { status } = req.body;
        const { requestId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(requestId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID."
            });
        }

        if (!["accepted", "rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be accepted or rejected."
            });
        }

        const connection = await Connection.findOne({
            _id: requestId,
            recipient: req.user.id,
            status: "pending"
        });

        if (!connection) {
            return res.status(404).json({
                success: false,
                message: "Pending connection request not found."
            });
        }

        connection.status = status;
        await connection.save();
        if (status === "accepted") {
    await createNotification({
        recipient: connection.requester,
        sender: req.user.id,
        type: "connection_accepted",
        message: "Your connection request was accepted.",
        relatedId: connection._id
    });
}

        return res.status(200).json({
            success: true,
            message: `Connection request ${status} successfully.`,
            connection
        });
    } catch (error) {
        console.error("Respond Connection Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

// CANCEL SENT REQUEST
export const cancelConnectionRequest = async (req, res) => {
    try {
        const { requestId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(requestId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid request ID."
            });
        }

        const connection = await Connection.findOneAndDelete({
            _id: requestId,
            requester: req.user.id,
            status: "pending"
        });

        if (!connection) {
            return res.status(404).json({
                success: false,
                message: "Pending sent request not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Connection request cancelled successfully."
        });
    } catch (error) {
        console.error("Cancel Connection Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

// GET RECEIVED AND SENT REQUESTS
export const getConnectionRequests = async (req, res) => {
    try {
        const userId = req.user.id;

        const [received, sent] = await Promise.all([
            Connection.find({
                recipient: userId,
                status: "pending"
            })
                .populate("requester", "enrollmentNumber")
                .sort({ createdAt: -1 })
                .lean(),

            Connection.find({
                requester: userId,
                status: "pending"
            })
                .populate("recipient", "enrollmentNumber")
                .sort({ createdAt: -1 })
                .lean()
        ]);

        const otherUserIds = [
            ...received.map(item => item.requester?._id),
            ...sent.map(item => item.recipient?._id)
        ].filter(Boolean);

        const students = await Student.find({
            userId: { $in: otherUserIds }
        })
            .select("userId fullName profilePhoto")
            .lean();

        const studentMap = new Map(
            students.map(student => [
                student.userId.toString(),
                {
                    fullName: student.fullName,
                    profilePhoto: student.profilePhoto
                }
            ])
        );

        const safeReceived = received.map(item => ({
            _id: item._id,
            status: item.status,
            createdAt: item.createdAt,
            student: studentMap.get(item.requester._id.toString()) || null
        }));

        const safeSent = sent.map(item => ({
            _id: item._id,
            status: item.status,
            createdAt: item.createdAt,
            student: studentMap.get(item.recipient._id.toString()) || null
        }));

        return res.status(200).json({
            success: true,
            message: "Connection requests fetched successfully.",
            received: safeReceived,
            sent: safeSent
        });
    } catch (error) {
        console.error("Get Connection Requests Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};

// GET ACCEPTED CONNECTIONS
export const getMyConnections = async (req, res) => {
    try {
        const userId = req.user.id;

        const connections = await Connection.find({
            status: "accepted",
            $or: [
                { requester: userId },
                { recipient: userId }
            ]
        }).lean();

        const otherUserIds = connections.map(connection =>
            connection.requester.toString() === userId.toString()
                ? connection.recipient
                : connection.requester
        );

        const students = await Student.find({
            userId: { $in: otherUserIds }
        })
            .select("userId fullName profilePhoto bio skills")
            .lean();

        return res.status(200).json({
            success: true,
            message: "Connections fetched successfully.",
            connections: students
        });
    } catch (error) {
        console.error("Get My Connections Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};
