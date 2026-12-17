
import Notification from "../models/Notification.js";

const createNotification = async ({
    recipient,
    sender,
    type,
    message,
    relatedId = null
}) => {
    try {
        // Do not notify yourself
        if (recipient.toString() === sender.toString()) {
            return null;
        }

        const notification = await Notification.create({
            recipient,
            sender,
            type,
            message,
            relatedId
        });

        // Send real-time notification
        const io = global.io;

        if (io) {
            io.to(recipient.toString()).emit(
                "new_notification",
                {
                    _id: notification._id,
                    sender,
                    type,
                    message,
                    relatedId,
                    isRead: false,
                    createdAt: notification.createdAt
                }
            );
        }

        return notification;

    } catch (error) {
        console.error("Create Notification Error:", error);
        return null;
    }
};

export default createNotification;
