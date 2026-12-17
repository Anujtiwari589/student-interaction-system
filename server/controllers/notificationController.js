
import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import Student from "../models/Student.js";

// GET MY NOTIFICATIONS
export const getMyNotifications = async (req, res) => {
    try {
        const userId = req.user.id;

        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit, 10) || 20)
        );

        const [notifications, total, unreadCount] = await Promise.all([
            Notification.find({ recipient: userId })
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),

            Notification.countDocuments({
                recipient: userId
            }),

            Notification.countDocuments({
                recipient: userId,
                isRead: false
            })
        ]);

        const senderIds = [
            ...new Set(
                notifications.map(item => item.sender.toString())
            )
        ];

        const students = await Student.find({
            userId: { $in: senderIds }
        })
            .select("userId fullName profilePhoto")
            .lean();

        const studentMap = new Map(
            students.map(student => [
                student.userId.toString(),
                {
                    userId: student.userId,
                    fullName: student.fullName,
                    profilePhoto: student.profilePhoto
                }
            ])
        );

        const safeNotifications = notifications.map(item => ({
            ...item,
            sender: studentMap.get(item.sender.toString()) || null
        }));

        return res.status(200).json({
            success: true,
            notifications: safeNotifications,
            unreadCount,
            pagination: {
                currentPage: page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error("Get Notifications Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};


// MARK SINGLE NOTIFICATION AS READ
export const markNotificationAsRead = async (req, res) => {
    try {
        const { notificationId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(notificationId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID."
            });
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: notificationId,
                recipient: req.user.id
            },
            {
                $set: { isRead: true }
            },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            notification
        });

    } catch (error) {
        console.error("Mark Notification Read Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};


// MARK ALL NOTIFICATIONS AS READ
export const markAllNotificationsAsRead = async (req, res) => {
    try {
        const result = await Notification.updateMany(
            {
                recipient: req.user.id,
                isRead: false
            },
            {
                $set: { isRead: true }
            }
        );

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read.",
            modifiedCount: result.modifiedCount
        });

    } catch (error) {
        console.error("Mark All Notifications Read Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};
