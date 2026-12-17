
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

function PublicProfile() {
    const { studentId } = useParams();

    const [student, setStudent] = useState(null);
    const [photoUrl, setPhotoUrl] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [connectionStatus, setConnectionStatus] = useState("loading");
    const [requestId, setRequestId] = useState(null);
    const [actionLoading, setActionLoading] = useState(false);
    const [message, setMessage] = useState("");

    // Fetch public profile
    useEffect(() => {
        let cancelled = false;
        let objectUrl = "";

        const fetchPublicProfile = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get(
                    `/students/profile/${studentId}`
                );

                const profile =
                    response.data.profile ||
                    response.data.student ||
                    response.data.data;

                if (!profile) {
                    throw new Error("Student profile not found.");
                }

                if (cancelled) return;

                setStudent(profile);

                if (profile.profilePhoto) {
                    try {
                        const photoResponse = await api.get(
                            `/students/profile/photo/${encodeURIComponent(
                                profile.profilePhoto
                            )}`,
                            { responseType: "blob" }
                        );

                        if (cancelled) return;

                        objectUrl = URL.createObjectURL(
                            photoResponse.data
                        );

                        setPhotoUrl(objectUrl);
                    } catch {
                        if (!cancelled) setPhotoUrl("");
                    }
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        err.message ||
                        "Unable to load student profile."
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchPublicProfile();

        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [studentId]);

    // Fetch connection status
    useEffect(() => {
        if (!student?.userId) return;

        let cancelled = false;

        const fetchConnectionStatus = async () => {
            try {
                setConnectionStatus("loading");

                const response = await api.get("/connections/requests");
                const data = response.data;

                const received = data.received || [];
                const sent = data.sent || [];

                const incomingRequest = received.find(
                    (item) =>
                        String(item.requester?.userId || item.requester?._id) ===
                        String(student.userId)
                );

                const outgoingRequest = sent.find(
                    (item) =>
                        String(item.recipient?.userId || item.recipient?._id) ===
                        String(student.userId)
                );

                if (cancelled) return;

                if (incomingRequest) {
                    setConnectionStatus("received");
                    setRequestId(incomingRequest._id);
                    return;
                }

                if (outgoingRequest) {
                    setConnectionStatus("sent");
                    setRequestId(outgoingRequest._id);
                    return;
                }

                const connectionsResponse = await api.get("/connections/my");

                const connections =
                    connectionsResponse.data.connections || [];

                const isConnected = connections.some(
                    (item) =>
                        String(item.userId) === String(student.userId)
                );

                if (!cancelled) {
                    setConnectionStatus(
                        isConnected ? "connected" : "none"
                    );
                    setRequestId(null);
                }
            } catch (err) {
                if (!cancelled) {
                    setConnectionStatus("none");
                    setMessage(
                        err.response?.data?.message ||
                        "Unable to check connection status."
                    );
                }
            }
        };

        fetchConnectionStatus();

        return () => {
            cancelled = true;
        };
    }, [student?.userId]);

    // Send request
    const sendRequest = async () => {
        try {
            setActionLoading(true);
            setMessage("");

            const response = await api.post("/connections/request", {
                recipientId: student.userId
            });

            setRequestId(response.data.connection._id);
            setConnectionStatus("sent");
            setMessage("Connection request sent successfully.");
        } catch (err) {
            setMessage(
                err.response?.data?.message ||
                "Unable to send connection request."
            );
        } finally {
            setActionLoading(false);
        }
    };

    // Cancel request
    const cancelRequest = async () => {
        try {
            setActionLoading(true);
            setMessage("");

            await api.delete(`/connections/request/${requestId}`);

            setConnectionStatus("none");
            setRequestId(null);
            setMessage("Connection request cancelled.");
        } catch (err) {
            setMessage(
                err.response?.data?.message ||
                "Unable to cancel request."
            );
        } finally {
            setActionLoading(false);
        }
    };

    // Accept or reject request
    const respondToRequest = async (status) => {
        try {
            setActionLoading(true);
            setMessage("");

            await api.patch(`/connections/request/${requestId}`, {
                status
            });

            if (status === "accepted") {
                setConnectionStatus("connected");
                setMessage("Connection request accepted.");
            } else {
                setConnectionStatus("none");
                setRequestId(null);
                setMessage("Connection request rejected.");
            }
        } catch (err) {
            setMessage(
                err.response?.data?.message ||
                "Unable to respond to request."
            );
        } finally {
            setActionLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <p className="text-gray-500">
                    Loading student profile...
                </p>
            </div>
        );
    }

    if (error || !student) {
        return (
            <div className="min-h-screen bg-gray-50 px-5 py-10">
                <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-white p-8 text-center">
                    <h2 className="text-xl font-semibold text-gray-800">
                        Unable to Open Profile
                    </h2>

                    <p className="mt-2 text-red-600">
                        {error || "Student profile not found."}
                    </p>

                    <Link
                        to="/discover"
                        className="mt-5 inline-block rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700"
                    >
                        Back to Discover
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="mx-auto max-w-4xl px-5 py-8">

                <Link
                    to="/discover"
                    className="text-sm font-medium text-blue-600 hover:underline"
                >
                    ← Back to Discover
                </Link>

                {/* Profile Header */}
                <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">

                        {photoUrl ? (
                            <img
                                src={photoUrl}
                                alt={student.fullName || "Student"}
                                className="h-24 w-24 shrink-0 rounded-full object-cover"
                            />
                        ) : (
                            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-blue-100 text-4xl font-bold text-blue-700">
                                {student.fullName?.charAt(0)?.toUpperCase() || "S"}
                            </div>
                        )}

                        <div className="flex-1 text-center sm:text-left">
                            <h1 className="text-2xl font-bold text-gray-900">
                                {student.fullName || "Student"}
                            </h1>

                            <p className="mt-1 text-gray-600">
                                {student.branch || "Branch not specified"}
                            </p>

                            <p className="mt-1 text-sm text-gray-500">
                                {student.department || "Department not specified"}
                            </p>

                            {student.bio && (
                                <p className="mt-4 max-w-2xl text-gray-600">
                                    {student.bio}
                                </p>
                            )}

                            {/* Connection Actions */}
                            <div className="mt-5 flex flex-wrap justify-center gap-3 sm:justify-start">

                                {connectionStatus === "loading" && (
                                    <button
                                        disabled
                                        className="rounded-lg bg-gray-200 px-5 py-2 text-gray-600"
                                    >
                                        Checking...
                                    </button>
                                )}

                                {connectionStatus === "none" && (
                                    <button
                                        onClick={sendRequest}
                                        disabled={actionLoading || !student.userId}
                                        className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                    >
                                        {actionLoading ? "Sending..." : "Send Connection Request"}
                                    </button>
                                )}

                                {connectionStatus === "sent" && (
                                    <button
                                        onClick={cancelRequest}
                                        disabled={actionLoading}
                                        className="rounded-lg border border-gray-300 px-5 py-2 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
                                    >
                                        {actionLoading ? "Please wait..." : "Cancel Request"}
                                    </button>
                                )}

                                {connectionStatus === "received" && (
                                    <>
                                        <button
                                            onClick={() => respondToRequest("accepted")}
                                            disabled={actionLoading}
                                            className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                                        >
                                            Accept
                                        </button>

                                        <button
                                            onClick={() => respondToRequest("rejected")}
                                            disabled={actionLoading}
                                            className="rounded-lg border border-red-300 px-5 py-2 font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                                        >
                                            Reject
                                        </button>
                                    </>
                                )}

                                {connectionStatus === "connected" && (
                                    <>
                                        <span className="rounded-lg bg-green-100 px-5 py-2 font-medium text-green-700">
                                            Connected
                                        </span>

                                        <Link
                                            to="/messages"
                                            className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700"
                                        >
                                            Message
                                        </Link>
                                    </>
                                )}
                            </div>

                            {message && (
                                <p className="mt-3 text-sm text-gray-600">
                                    {message}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Academic Details */}
                {student.privacy?.showAcademicDetails !== false && (
                    <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                        <h2 className="text-lg font-semibold text-gray-900">
                            Academic Details
                        </h2>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2">
                            <div>
                                <p className="text-sm text-gray-500">Department</p>
                                <p className="font-medium text-gray-800">
                                    {student.department || "N/A"}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-gray-500">Branch</p>
                                <p className="font-medium text-gray-800">
                                    {student.branch || "N/A"}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-gray-500">Academic Year</p>
                                <p className="font-medium text-gray-800">
                                    {student.academicYear || "N/A"}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-gray-500">Semester</p>
                                <p className="font-medium text-gray-800">
                                    {student.semester || "N/A"}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Skills */}
                <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">Skills</h2>

                    {student.skills?.length > 0 ? (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {student.skills.map((skill, index) => (
                                <span
                                    key={index}
                                    className="rounded-full bg-blue-50 px-4 py-2 text-sm text-blue-700"
                                >
                                    {skill}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <p className="mt-3 text-sm text-gray-500">
                            No skills added yet.
                        </p>
                    )}
                </div>

                {/* Interests */}
                <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">Interests</h2>

                    {student.interests?.length > 0 ? (
                        <div className="mt-4 flex flex-wrap gap-2">
                            {student.interests.map((interest, index) => (
                                <span
                                    key={index}
                                    className="rounded-full bg-gray-100 px-4 py-2 text-sm text-gray-700"
                                >
                                    {interest}
                                </span>
                            ))}
                        </div>
                    ) : (
                        <p className="mt-3 text-sm text-gray-500">
                            No interests added yet.
                        </p>
                    )}
                </div>

                {/* Projects */}
                <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">Projects</h2>

                    {student.projects?.length > 0 ? (
                        <div className="mt-4 space-y-4">
                            {student.projects.map((project, index) => (
                                <div
                                    key={index}
                                    className="rounded-lg border border-gray-100 bg-gray-50 p-4"
                                >
                                    <h3 className="font-semibold text-gray-800">
                                        {project.title}
                                    </h3>

                                    {project.description && (
                                        <p className="mt-2 text-sm text-gray-600">
                                            {project.description}
                                        </p>
                                    )}

                                    {project.projectLink && (
                                        <a
                                            href={project.projectLink}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="mt-3 inline-block text-sm font-medium text-blue-600 hover:underline"
                                        >
                                            View Project →
                                        </a>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="mt-3 text-sm text-gray-500">
                            No projects added yet.
                        </p>
                    )}
                </div>

                {/* Achievements */}
                <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-semibold text-gray-900">Achievements</h2>

                    {student.achievements?.length > 0 ? (
                        <ul className="mt-4 space-y-3">
                            {student.achievements.map((achievement, index) => (
                                <li
                                    key={index}
                                    className="flex items-start gap-3 text-gray-700"
                                >
                                    <span className="text-blue-600">🏆</span>
                                    <span>{achievement}</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-3 text-sm text-gray-500">
                            No achievements added yet.
                        </p>
                    )}
                </div>

            </div>
        </div>
    );
}

export default PublicProfile;
