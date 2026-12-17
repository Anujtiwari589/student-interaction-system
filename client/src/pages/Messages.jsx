
import {
    useCallback,
    useEffect,
    useRef,
    useState
} from "react";

import {
    useLocation,
    useNavigate
} from "react-router-dom";

import api from "../services/api";
import { connectSocket } from "../services/socket";

const Messages = () => {
    const location = useLocation();
    const navigate = useNavigate();

    const [conversations, setConversations] = useState([]);
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState("");

    const [loading, setLoading] = useState(true);
    const [openingConversation, setOpeningConversation] = useState(false);
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [sending, setSending] = useState(false);

    const [error, setError] = useState("");

    const messagesEndRef = useRef(null);
    const selectedIdRef = useRef(null);
    const processedLocationKeyRef = useRef(null);

    const currentUserId = (() => {
        try {
            const token = sessionStorage.getItem("vibemeta_token");

            if (!token) return null;

            const payload = JSON.parse(
                atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
            );

            return payload.userId;
        } catch {
            return null;
        }
    })();
   console.log(
    "MESSAGE DATA:",
    JSON.stringify(messages[0], null, 2)
);

console.log(
    "CURRENT USER ID:",
    currentUserId
);

console.log(
    "SENDER ID:",
    messages[0]?.sender?._id || messages[0]?.sender
);
    // Fetch all conversations
    const fetchConversations = useCallback(async () => {
        try {
            const response = await api.get("/messages/conversations");

            const list =
                response.data.conversations ||
                response.data.data?.conversations ||
                [];

            setConversations(list);

            return list;

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load conversations."
            );

            return [];
        } finally {
            setLoading(false);
        }
    }, []);

    // Fetch messages of selected conversation
    const fetchMessages = useCallback(async (conversationId, showLoader = false) => {
        if (!conversationId) return;

        if (showLoader) {
            setMessagesLoading(true);
        }

        try {
            const response = await api.get(
                `/messages/${conversationId}/messages`
            );

            const list =
                response.data.messages ||
                response.data.data?.messages ||
                [];

            setMessages(list);

            await api.patch(`/messages/${conversationId}/read`);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load messages."
            );
        } finally {
            setMessagesLoading(false);
        }
    }, []);

    // Initial conversations fetch
    useEffect(() => {
        fetchConversations();
    }, [fetchConversations]);

    // Create or get conversation when arriving from Connections
    useEffect(() => {
        const recipientId = location.state?.recipientId;

        if (!recipientId) return;

        // Prevent duplicate API calls for the same navigation
        if (processedLocationKeyRef.current === location.key) {
            return;
        }

        processedLocationKeyRef.current = location.key;

        const openConversation = async () => {
            setOpeningConversation(true);
            setError("");

            try {
                // Create conversation or get existing conversation
                const response = await api.post(
                    "/messages/conversation",
                    {
                        recipientId
                    }
                );

                const createdConversation =
                    response.data.conversation ||
                    response.data.data?.conversation;

                const conversationId = createdConversation?._id;

                if (!conversationId) {
                    throw new Error(
                        "Conversation could not be created."
                    );
                }

                // Refresh sidebar conversations
                const updatedConversations = await fetchConversations();

                // Find the conversation with participant details
                let conversation = updatedConversations.find(
                    item => String(item._id) === String(conversationId)
                );

                // Fallback in case sidebar response has not returned it yet
                if (!conversation) {
                    conversation = {
                        _id: conversationId,
                        participant: {
                            userId: recipientId,
                            fullName: location.state?.recipientName || "Student",
                            profilePhoto: location.state?.recipientPhoto || null
                        },
                        lastMessage: null,
                        lastMessageAt: null
                    };

                    setConversations(previous => [
                        conversation,
                        ...previous.filter(
                            item => String(item._id) !== String(conversationId)
                        )
                    ]);
                }

                // Open selected chat automatically
                setSelectedConversation(conversation);

            } catch (err) {
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to open conversation."
                );
            } finally {
                setOpeningConversation(false);

                // Clear navigation state so refresh doesn't recreate the request
                navigate(location.pathname, {
                    replace: true,
                    state: null
                });
            }
        };

        openConversation();

    }, [
        location.key,
        location.pathname,
        location.state,
        navigate,
        fetchConversations
    ]);

    // Socket.IO real-time connection
    useEffect(() => {
        const token = sessionStorage.getItem("vibemeta_token");

        if (!token) return;

        const socket = connectSocket(token);

        if (!socket) return;

        const handleNewMessage = (message) => {
            fetchConversations();

            const eventConversationId =
                typeof message.conversation === "string"
                    ? message.conversation
                    : message.conversation?._id || message.conversationId;

            if (
                String(eventConversationId) ===
                String(selectedIdRef.current)
            ) {
                fetchMessages(selectedIdRef.current);
            }
        };

        const handleMessagesRead = (data) => {
            if (
                String(data.conversationId) !==
                String(selectedIdRef.current)
            ) {
                return;
            }

            const readMessageIds = new Set(
                (data.messageIds || []).map(id => String(id))
            );

            setMessages(previousMessages =>
                previousMessages.map(message => {
                    if (!readMessageIds.has(String(message._id))) {
                        return message;
                    }

                    const alreadyRead = (message.readBy || []).some(
                        item =>
                            String(item.user?._id || item.user) ===
                            String(data.readerId)
                    );

                    if (alreadyRead) return message;

                    return {
                        ...message,
                        readBy: [
                            ...(message.readBy || []),
                            {
                                user: data.readerId,
                                readAt: data.readAt
                            }
                        ]
                    };
                })
            );
        };

        socket.on("new_message", handleNewMessage);
        socket.on("messages_read", handleMessagesRead);

        return () => {
            socket.off("new_message", handleNewMessage);
            socket.off("messages_read", handleMessagesRead);
        };

    }, [fetchConversations, fetchMessages]);

    // Load messages whenever selected conversation changes
    useEffect(() => {
        if (!selectedConversation) {
            selectedIdRef.current = null;
            setMessages([]);
            return;
        }

        selectedIdRef.current = selectedConversation._id;

        fetchMessages(selectedConversation._id, true);

    }, [selectedConversation, fetchMessages]);

    // Auto-scroll to latest message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: "smooth"
        });
    }, [messages]);

    // Send message
    const handleSendMessage = async (e) => {
        e.preventDefault();

        const content = newMessage.trim();

        if (!content || !selectedConversation || sending) return;

        setSending(true);
        setError("");

        try {
            await api.post(
                `/messages/${selectedConversation._id}/messages`,
                { content }
            );

            setNewMessage("");

            await fetchMessages(selectedConversation._id);
            await fetchConversations();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Message could not be sent."
            );
        } finally {
            setSending(false);
        }
    };

    const getTime = (date) => {
        if (!date) return "";

        return new Date(date).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        });
    };

    const getInitial = (name) => {
        return name?.charAt(0)?.toUpperCase() || "S";
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                Loading messages...
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 p-4 md:p-8">
            <div className="max-w-7xl mx-auto">

                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-slate-900">
                        Messages
                    </h1>

                    <p className="text-sm text-slate-500 mt-1">
                        Connect and communicate with your college community.
                    </p>
                </div>

                {error && (
                    <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                        {error}

                        <button
                            onClick={() => setError("")}
                            className="ml-3 font-semibold"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[650px]">

                    {/* Conversations Sidebar */}
                    <aside className="border-r border-slate-200 md:col-span-1">

                        <div className="p-5 border-b border-slate-100">
                            <h2 className="font-semibold text-slate-800">
                                Your Conversations
                            </h2>
                        </div>

                        <div className="overflow-y-auto max-h-[580px]">

                            {conversations.length === 0 ? (
                                <div className="p-6 text-center text-sm text-slate-500">
                                    No conversations yet.

                                    <p className="mt-2">
                                        Connect with students to start chatting.
                                    </p>
                                </div>
                            ) : (
                                conversations.map((conversation) => {
                                    const participant = conversation.participant;

                                    const active =
                                        selectedConversation?._id === conversation._id;

                                    return (
                                        <button
                                            key={conversation._id}
                                            onClick={() =>
                                                setSelectedConversation(conversation)
                                            }
                                            className={`w-full flex items-center gap-3 p-4 text-left border-b border-slate-100 transition ${
                                                active
                                                    ? "bg-blue-50"
                                                    : "hover:bg-slate-50"
                                            }`}
                                        >
                                            <div className="w-11 h-11 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold shrink-0">
                                                {getInitial(participant?.fullName)}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <p className="font-semibold text-sm text-slate-800 truncate">
                                                    {participant?.fullName || "Student"}
                                                </p>

                                                <p className="text-xs text-slate-500 truncate mt-1">
                                                    {conversation.lastMessage?.content ||
                                                        "Start a conversation"}
                                                </p>
                                            </div>

                                            <span className="text-xs text-slate-400">
                                                {getTime(conversation.lastMessageAt)}
                                            </span>
                                        </button>
                                    );
                                })
                            )}

                        </div>
                    </aside>

                    {/* Chat Window */}
                    <section className="md:col-span-2 flex flex-col min-h-[650px]">

                        {!selectedConversation ? (
                            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">

                                <div className="w-16 h-16 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center text-2xl mb-4">
                                    <span>✉</span>
                                </div>

                                <h2 className="font-semibold text-slate-800">
                                    Welcome to VibeMeta Messages
                                </h2>

                                <p className="text-sm text-slate-500 mt-2">
                                    {openingConversation
                                        ? "Opening conversation..."
                                        : "Select a conversation to start chatting."}
                                </p>

                            </div>
                        ) : (
                            <>

                                {/* Chat Header */}
                                <div className="p-4 border-b border-slate-200 flex items-center gap-3">

                                    <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                                        {getInitial(
                                            selectedConversation.participant?.fullName
                                        )}
                                    </div>

                                    <div>
                                        <h3 className="font-semibold text-slate-800">
                                            {selectedConversation.participant?.fullName ||
                                                "Student"}
                                        </h3>

                                        <p className="text-xs text-green-600">
                                            VibeMeta Student
                                        </p>
                                    </div>

                                </div>

                                {/* Messages */}
                                <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 bg-slate-50">

                                    {messagesLoading ? (
                                        <p className="text-center text-sm text-slate-500">
                                            Loading messages...
                                        </p>
                                    ) : messages.length === 0 ? (
                                        <p className="text-center text-sm text-slate-500 mt-10">
                                            No messages yet. Say hello!
                                        </p>
                                    ) : (
                                        messages.map((message) => {
                                            const senderId =
    message.sender?.userId ||
    message.sender?._id ||
    message.sender;

const isMine =
    String(senderId) === String(currentUserId);
    
                                            const readBy = message.readBy || [];

                                            const isRead = readBy.some(
                                                (item) =>
                                                    String(item.user?._id || item.user) !==
                                                    String(currentUserId)
                                            );

                                            return (
                                                <div
                                                    key={message._id}
                                                    className={`flex ${
                                                        isMine
                                                            ? "justify-end"
                                                            : "justify-start"
                                                    }`}
                                                >
                                                    <div
                                                        className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${
                                                            isMine
                                                                ? "bg-blue-600 text-white rounded-br-sm"
                                                                : "bg-white text-slate-800 border border-slate-200 rounded-bl-sm"
                                                        }`}
                                                    >
                                                        <p className="text-sm break-words">
                                                            {message.content}
                                                        </p>

                                                        <div
                                                            className={`text-[10px] mt-2 text-right ${
                                                                isMine
                                                                    ? "text-blue-100"
                                                                    : "text-slate-400"
                                                            }`}
                                                        >
                                                            {getTime(message.createdAt)}

                                                            {isMine && (
                                                                <span className="ml-2">
                                                                    {isRead ? "✓✓ Read" : "✓ Sent"}
                                                                </span>
                                                            )}
                                                        </div>

                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}

                                    <div ref={messagesEndRef} />

                                </div>

                                {/* Message Input */}
                                <form
                                    onSubmit={handleSendMessage}
                                    className="p-4 border-t border-slate-200 flex gap-3"
                                >
                                    <input
                                        type="text"
                                        value={newMessage}
                                        onChange={(e) =>
                                            setNewMessage(e.target.value)
                                        }
                                        placeholder="Write a message..."
                                        maxLength={2000}
                                        className="flex-1 min-w-0 border border-slate-300 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                                    />

                                    <button
                                        type="submit"
                                        disabled={!newMessage.trim() || sending}
                                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 rounded-xl font-medium text-sm"
                                    >
                                        {sending ? "Sending..." : "Send"}
                                    </button>
                                </form>

                            </>
                        )}

                    </section>
                </div>
            </div>
        </div>
    );
};

export default Messages;
