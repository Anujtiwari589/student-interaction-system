
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import api from "../services/api";
import { connectSocket } from "../services/socket";

function NotificationBell() {
    const navigate = useNavigate();
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        let isMounted = true;

        const fetchUnreadCount = async () => {
            try {
                const response = await api.get("/notifications");

                if (isMounted) {
                    setUnreadCount(response.data.unreadCount || 0);
                }
            } catch (error) {
                console.error("Notification Count Error:", error);
            }
        };

        fetchUnreadCount();

        const token = sessionStorage.getItem("vibemeta_token");

        if (!token) return;

        const socket = connectSocket(token);

        if (!socket) return;

        const handleNewNotification = () => {
            setUnreadCount((previous) => previous + 1);
        };

        socket.on("new_notification", handleNewNotification);

        return () => {
            isMounted = false;
            socket.off("new_notification", handleNewNotification);
        };
    }, []);

    return (
        <button
            onClick={() => navigate("/notifications")}
            aria-label={`Notifications, ${unreadCount} unread`}
            className="relative rounded-lg border border-slate-200 px-4 py-2 text-lg text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
        >
            🔔

            {unreadCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                </span>
            )}
        </button>
    );
}

export default NotificationBell;
