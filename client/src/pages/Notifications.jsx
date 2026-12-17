import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { connectSocket } from "../services/socket";

function Notifications() {
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchNotifications = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/notifications");

            setNotifications(response.data.notifications || []);
            setUnreadCount(response.data.unreadCount || 0);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load notifications."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);
    useEffect(() => {
    const token = sessionStorage.getItem("vibemeta_token");

    if (!token) return;

    const socket = connectSocket(token);

    if (!socket) return;

    const handleNewNotification = (notification) => {
        setNotifications((previous) => {
            // Duplicate notification prevent karo
            if (previous.some((item) => item._id === notification._id)) {
                return previous;
            }

            return [notification, ...previous];
        });

        setUnreadCount((previous) => previous + 1);
    };

    socket.on("new_notification", handleNewNotification);

    return () => {
        socket.off("new_notification", handleNewNotification);
    };
}, []);

    const markAllAsRead = async () => {
        try {
            await api.patch("/notifications/read-all");

            setNotifications((previous) =>
                previous.map((item) => ({
                    ...item,
                    isRead: true
                }))
            );

            setUnreadCount(0);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update notifications."
            );
        }
    };

    const markAsRead = async (notificationId) => {
        try {
            await api.patch(
                `/notifications/${notificationId}/read`
            );

            setNotifications((previous) =>
                previous.map((item) =>
                    item._id === notificationId
                        ? { ...item, isRead: true }
                        : item
                )
            );

            setUnreadCount((count) => Math.max(0, count - 1));
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to mark notification as read."
            );
        }
    };

    const formatTime = (date) => {
        return new Date(date).toLocaleString();
    };

    return (
        <div className="min-h-screen bg-slate-50">
            <nav className="border-b border-slate-200 bg-white px-6 py-4">
                <div className="mx-auto flex max-w-4xl items-center justify-between">
                    <h1
                        onClick={() => navigate("/dashboard")}
                        className="cursor-pointer text-2xl font-bold text-blue-600"
                    >
                        VibeMeta
                    </h1>

                    <button
                        onClick={() => navigate("/dashboard")}
                        className="text-sm font-medium text-slate-600 hover:text-blue-600"
                    >
                        Dashboard
                    </button>
                </div>
            </nav>

            <main className="mx-auto max-w-4xl px-6 py-10">
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="text-3xl font-bold text-slate-800">
                            Notifications
                        </h2>

                        <p className="mt-2 text-sm text-slate-500">
                            You have {unreadCount} unread notifications.
                        </p>
                    </div>

                    <button
                        onClick={markAllAsRead}
                        disabled={unreadCount === 0}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Mark All as Read
                    </button>
                </div>

                {error && (
                    <div className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-600">
                        {error}
                    </div>
                )}

                {loading ? (
                    <div className="rounded-xl bg-white p-10 text-center text-slate-500">
                        Loading notifications...
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="rounded-xl border border-slate-100 bg-white p-10 text-center shadow-sm">
                        <div className="mb-3 text-4xl">🔔</div>
                        <h3 className="font-semibold text-slate-800">
                            No notifications yet
                        </h3>
                        <p className="mt-2 text-sm text-slate-500">
                            Your latest updates will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {notifications.map((notification) => (
                            <div
                                key={notification._id}
                                className={`flex items-start justify-between gap-4 rounded-xl border p-5 shadow-sm ${
                                    notification.isRead
                                        ? "border-slate-100 bg-white"
                                        : "border-blue-100 bg-blue-50"
                                }`}
                            >
                                <div className="min-w-0">
                                    <p className="font-medium text-slate-800">
                                        {notification.message}
                                    </p>

                                    <p className="mt-2 text-xs text-slate-500">
                                        {formatTime(notification.createdAt)}
                                    </p>

                                    {!notification.isRead && (
                                        <span className="mt-3 inline-block rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-700">
                                            New
                                        </span>
                                    )}
                                </div>

                                {!notification.isRead && (
                                    <button
                                        onClick={() => markAsRead(notification._id)}
                                        className="shrink-0 text-sm font-semibold text-blue-600 hover:text-blue-800"
                                    >
                                        Mark Read
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
}

export default Notifications;
