
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function Connections() {
    const navigate = useNavigate();

    const [received, setReceived] = useState([]);
    const [sent, setSent] = useState([]);
    const [connections, setConnections] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const fetchConnections = async () => {
        try {
            setLoading(true);
            setError("");

            const [requestsResponse, connectionsResponse] =
                await Promise.all([
                    api.get("/connections/requests"),
                    api.get("/connections/my")
                ]);

            setReceived(requestsResponse.data.received || []);
            setSent(requestsResponse.data.sent || []);
            setConnections(connectionsResponse.data.connections || []);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load connections."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchConnections();
    }, []);

    const respondToRequest = async (requestId, status) => {
        try {
            setMessage("");
            setError("");

            await api.patch(`/connections/request/${requestId}`, {
                status
            });

            setMessage(
                status === "accepted"
                    ? "Connection request accepted."
                    : "Connection request rejected."
            );

            await fetchConnections();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update request."
            );
        }
    };

    const cancelRequest = async (requestId) => {
        try {
            setMessage("");
            setError("");

            await api.delete(`/connections/request/${requestId}`);

            setMessage("Connection request cancelled.");

            await fetchConnections();

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to cancel request."
            );
        }
    };

    // Open chat with selected connected student
    const openChat = (student) => {
        const recipientId = student.userId?._id || student.userId;

        if (!recipientId) {
            setError("Student ID is missing. Unable to open chat.");
            return;
        }

        navigate("/messages", {
            state: {
                recipientId,
                recipientName: student.fullName,
                recipientPhoto: student.profilePhoto
            }
        });
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p className="text-gray-600">
                    Loading connections...
                </p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 px-4 py-8">
            <div className="max-w-6xl mx-auto">

                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">
                        My Connections
                    </h1>

                    <p className="text-gray-600 mt-2">
                        Manage your college connections.
                    </p>
                </div>

                {error && (
                    <div className="mb-4 rounded-lg bg-red-100 p-3 text-red-700">
                        {error}
                    </div>
                )}

                {message && (
                    <div className="mb-4 rounded-lg bg-green-100 p-3 text-green-700">
                        {message}
                    </div>
                )}

                {/* RECEIVED REQUESTS */}
                <section className="mb-10">
                    <h2 className="text-xl font-semibold mb-4">
                        Received Requests ({received.length})
                    </h2>

                    {received.length === 0 ? (
                        <p className="text-gray-500">
                            No pending received requests.
                        </p>
                    ) : (
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {received.map((request) => (
                                <div
                                    key={request._id}
                                    className="bg-white border rounded-xl p-5 shadow-sm"
                                >
                                    <h3 className="font-semibold text-gray-900">
                                        {request.student?.fullName || "Student"}
                                    </h3>

                                    <p className="text-sm text-gray-500 mt-1">
                                        Wants to connect with you
                                    </p>

                                    <div className="flex gap-2 mt-4">
                                        <button
                                            onClick={() =>
                                                respondToRequest(
                                                    request._id,
                                                    "accepted"
                                                )
                                            }
                                            className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700"
                                        >
                                            Accept
                                        </button>

                                        <button
                                            onClick={() =>
                                                respondToRequest(
                                                    request._id,
                                                    "rejected"
                                                )
                                            }
                                            className="flex-1 border border-red-300 text-red-600 py-2 rounded-lg hover:bg-red-50"
                                        >
                                            Reject
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* SENT REQUESTS */}
                <section className="mb-10">
                    <h2 className="text-xl font-semibold mb-4">
                        Sent Requests ({sent.length})
                    </h2>

                    {sent.length === 0 ? (
                        <p className="text-gray-500">
                            No pending sent requests.
                        </p>
                    ) : (
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {sent.map((request) => (
                                <div
                                    key={request._id}
                                    className="bg-white border rounded-xl p-5 shadow-sm"
                                >
                                    <h3 className="font-semibold text-gray-900">
                                        {request.student?.fullName || "Student"}
                                    </h3>

                                    <p className="text-sm text-gray-500 mt-1">
                                        Request pending
                                    </p>

                                    <button
                                        onClick={() =>
                                            cancelRequest(request._id)
                                        }
                                        className="mt-4 w-full border border-red-300 text-red-600 py-2 rounded-lg hover:bg-red-50"
                                    >
                                        Cancel Request
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* MY CONNECTIONS */}
                <section>
                    <h2 className="text-xl font-semibold mb-4">
                        Connected Students ({connections.length})
                    </h2>

                    {connections.length === 0 ? (
                        <p className="text-gray-500">
                            You have no connections yet.
                        </p>
                    ) : (
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {connections.map((student) => (
                                <div
                                    key={student.userId}
                                    className="bg-white border rounded-xl p-5 shadow-sm"
                                >
                                    <div className="flex items-center gap-3">
                                        {student.profilePhoto ? (
                                            <img
                                                src={`http://localhost:5000/api/student/profile/photo/${encodeURIComponent(student.profilePhoto)}`}
                                                alt={student.fullName}
                                                className="w-12 h-12 rounded-full object-cover"
                                            />
                                        ) : (
                                            <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-lg">
                                                {student.fullName?.charAt(0) || "S"}
                                            </div>
                                        )}

                                        <div>
                                            <h3 className="font-semibold text-gray-900">
                                                {student.fullName}
                                            </h3>

                                            <p className="text-sm text-green-600">
                                                Connected
                                            </p>
                                        </div>
                                    </div>

                                    {student.bio && (
                                        <p className="text-sm text-gray-600 mt-3">
                                            {student.bio}
                                        </p>
                                    )}

                                    <button
                                        onClick={() => openChat(student)}
                                        className="mt-4 w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
                                    >
                                        Message
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

            </div>
        </div>
    );
}

export default Connections;
