
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import api from "../services/api";
import { logout } from "../redux/authSlice";

function AdminDashboard() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const user = useSelector((state) => state.auth.user);

    // Verification states
    const [verifications, setVerifications] = useState([]);
    const [loading, setLoading] = useState(true);

    // Student management states
    const [statistics, setStatistics] = useState({
        totalStudents: 0,
        pendingCount: 0,
        activeCount: 0,
        rejectedCount: 0
    });

    const [students, setStudents] = useState([]);
    const [studentLoading, setStudentLoading] = useState(true);

    // Common states
    const [error, setError] = useState("");
    const [processingId, setProcessingId] = useState(null);
    const [documentLoadingId, setDocumentLoadingId] = useState(null);

    // Document preview states
    const [documentUrl, setDocumentUrl] = useState("");
    const [selectedStudent, setSelectedStudent] = useState(null);

    // Search and pagination states
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    // Student profile modal state
    const [selectedManagedStudent, setSelectedManagedStudent] = useState(null);
    const [profileDetails, setProfileDetails] = useState(null);
    const [profileLoading, setProfileLoading] = useState(false);
    const [profileError, setProfileError] = useState("");

    // Fetch pending verification applications
    const fetchPendingVerifications = async () => {
        try {
            setLoading(true);

            const response = await api.get(
                "/admin/verifications/pending"
            );

            setVerifications(response.data.verifications || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load pending applications."
            );
        } finally {
            setLoading(false);
        }
    };

    // Fetch student statistics and student accounts
    const fetchStudentManagement = async (
        page = currentPage,
        status = statusFilter,
        search = searchTerm
    ) => {
        try {
            setStudentLoading(true);

            const params = {
                page,
                limit: 10
            };

            if (search.trim()) {
                params.search = search.trim();
            }

            if (status !== "all") {
                params.status = status;
            }

            const response = await api.get("/admin/students", {
                params
            });

            setStatistics(response.data.statistics || {
                totalStudents: 0,
                pendingCount: 0,
                activeCount: 0,
                rejectedCount: 0
            });

            setStudents(response.data.students || []);

            setTotalPages(
                Math.max(1, response.data.pagination?.totalPages || 1)
            );

            setCurrentPage(page);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load student accounts."
            );
        } finally {
            setStudentLoading(false);
        }
    };

    // Fetch dashboard data
    const refreshDashboard = () => {
    setError("");

    fetchPendingVerifications();

    fetchStudentManagement(
        1,
        statusFilter,
        searchTerm
    );
};

    useEffect(() => {
        refreshDashboard();
    }, []);

    // Clean up document preview URL
    useEffect(() => {
        return () => {
            if (documentUrl) {
                URL.revokeObjectURL(documentUrl);
            }
        };
    }, [documentUrl]);

    // Logout
    const handleLogout = () => {
        sessionStorage.removeItem("vibemeta_token");
        dispatch(logout());

        navigate("/login", { replace: true });
    };

    // Search students
    const handleSearch = (e) => {
        e.preventDefault();

        fetchStudentManagement(
            1,
            statusFilter,
            searchTerm
        );
    };

    // Change status filter
    const handleStatusChange = (e) => {
        const newStatus = e.target.value;

        setStatusFilter(newStatus);

        fetchStudentManagement(
            1,
            newStatus,
            searchTerm
        );
    };

    // View college ID document
    const handleViewDocument = async (student) => {
        try {
            setError("");
            setDocumentLoadingId(student.verificationId);

            const response = await api.get(
                `/admin/verifications/${student.verificationId}/document`,
                { responseType: "blob" }
            );

            const url = URL.createObjectURL(response.data);

            setDocumentUrl(url);
            setSelectedStudent(student);

        } catch (err) {
            let message = "Unable to open College ID document.";

            if (err.response?.data instanceof Blob) {
                try {
                    const responseText = await err.response.data.text();
                    const errorData = JSON.parse(responseText);

                    message = errorData.message || message;
                } catch {
                    // Keep default error message
                }
            } else {
                message = err.response?.data?.message || message;
            }

            setError(message);
        } finally {
            setDocumentLoadingId(null);
        }
    };

    // Close document preview
    const closeDocument = () => {
        setDocumentUrl("");
        setSelectedStudent(null);
    };

    // Approve student
    const handleApprove = async (verificationId) => {
        const confirmed = window.confirm(
            "Are you sure you want to approve this student?"
        );

        if (!confirmed) return;

        try {
            setProcessingId(verificationId);
            setError("");

            await api.patch(
                `/admin/verifications/${verificationId}/approve`
            );

            setVerifications((previous) =>
                previous.filter(
                    (item) => item.verificationId !== verificationId
                )
            );

            await fetchStudentManagement(
                currentPage,
                statusFilter,
                searchTerm
            );

            if (
                selectedStudent?.verificationId === verificationId
            ) {
                closeDocument();
            }

            window.alert("Student approved successfully!");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to approve student."
            );
        } finally {
            setProcessingId(null);
        }
    };

    // Reject student
    const handleReject = async (verificationId) => {
        const rejectionReason = window.prompt(
            "Enter the reason for rejecting this application:"
        );

        if (!rejectionReason?.trim()) return;

        try {
            setProcessingId(verificationId);
            setError("");

            await api.patch(
                `/admin/verifications/${verificationId}/reject`,
                { rejectionReason: rejectionReason.trim() }
            );

            setVerifications((previous) =>
                previous.filter(
                    (item) => item.verificationId !== verificationId
                )
            );

            await fetchStudentManagement(
                currentPage,
                statusFilter,
                searchTerm
            );

            if (
                selectedStudent?.verificationId === verificationId
            ) {
                closeDocument();
            }

            window.alert("Student rejected successfully!");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to reject student."
            );
        } finally {
            setProcessingId(null);
        }
    };
    // Fetch complete student profile
const handleViewProfile = async (student) => {
    try {
        setSelectedManagedStudent(student);
        setProfileDetails(null);
        setProfileError("");
        setProfileLoading(true);

        const response = await api.get(
            `/admin/students/${student.userId}`
        );

        setProfileDetails(response.data.student);

    } catch (err) {
        setProfileError(
            err.response?.data?.message ||
            "Unable to load complete student profile."
        );
    } finally {
        setProfileLoading(false);
    }
};

// Close student profile modal
const closeProfileModal = () => {
    setSelectedManagedStudent(null);
    setProfileDetails(null);
    setProfileError("");
};

    return (
        <div className="min-h-screen bg-slate-50">

            {/* Top Navbar */}
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-[1600px] items-center justify-between px-5 py-4 sm:px-8">

                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold text-white">
                            V
                        </div>

                        <div>
                            <h1 className="text-xl font-bold text-slate-800">
                                VibeMeta
                            </h1>

                            <p className="text-xs text-slate-500">
                                Administration Portal
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="hidden text-right sm:block">
                            <p className="text-sm font-semibold text-slate-800">
                                {user?.enrollmentNumber || "Administrator"}
                            </p>

                            <p className="text-xs text-blue-600">
                                Administrator
                            </p>
                        </div>

                        <button
                            onClick={handleLogout}
                            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-100"
                        >
                            Logout
                        </button>
                    </div>
                </div>
            </header>

            <div className="mx-auto flex max-w-[1600px]">

                {/* Sidebar */}
                <aside className="hidden min-h-[calc(100vh-73px)] w-64 shrink-0 border-r border-slate-200 bg-white p-5 md:block">

                    <p className="mb-4 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
                        Administration
                    </p>

                    <button
                        onClick={() =>
                            window.scrollTo({
                                top: 0,
                                behavior: "smooth"
                            })
                        }
                        className="flex w-full items-center gap-3 rounded-xl bg-blue-50 px-4 py-3 text-left font-semibold text-blue-700"
                    >
                        <span>▦</span>
                        Dashboard
                    </button>

                    <button
                        onClick={() =>
                            document.getElementById("verifications")?.scrollIntoView({
                                behavior: "smooth"
                            })
                        }
                        className="mt-2 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-slate-600 transition hover:bg-slate-100"
                    >
                        <span>✓</span>
                        Student Verifications
                    </button>

                    <button
                        onClick={() =>
                            document.getElementById("student-management")?.scrollIntoView({
                                behavior: "smooth"
                            })
                        }
                        className="mt-2 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-slate-600 transition hover:bg-slate-100"
                    >
                        <span>👥</span>
                        Student Management
                    </button>

                    <div className="mt-8 rounded-xl bg-slate-50 p-4">
                        <p className="text-sm font-semibold text-slate-800">
                            Admin Access
                        </p>

                        <p className="mt-2 text-xs leading-5 text-slate-500">
                            Review student applications and manage college community access.
                        </p>
                    </div>
                </aside>

                {/* Main Content */}
                <main className="min-w-0 flex-1 p-5 sm:p-8">

                    {/* Page Heading */}
                    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <p className="text-sm font-medium text-blue-600">
                                Administration / Overview
                            </p>

                            <h2 className="mt-2 text-3xl font-bold text-slate-800">
                                Admin Dashboard
                            </h2>

                            <p className="mt-2 text-sm text-slate-500">
                                Monitor and manage student accounts and verification requests.
                            </p>
                        </div>

                        <button
                            onClick={refreshDashboard}
                            disabled={loading || studentLoading}
                            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                        >
                            {loading || studentLoading
                                ? "Refreshing..."
                                : "↻ Refresh"}
                        </button>
                    </div>

                    {/* Statistics */}
                    <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

                        {/* Total Students */}
                        <div className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-slate-500">
                                    Total Students
                                </p>

                                <span className="rounded-lg bg-blue-50 p-3 text-xl">
                                    👥
                                </span>
                            </div>

                            <p className="mt-4 text-4xl font-bold text-blue-600">
                                {studentLoading ? "..." : statistics.totalStudents}
                            </p>

                            <p className="mt-2 text-xs text-slate-400">
                                Registered student accounts
                            </p>
                        </div>

                        {/* Pending Applications */}
                        <div className="rounded-2xl border border-amber-100 bg-white p-6 shadow-sm">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-slate-500">
                                    Pending Applications
                                </p>

                                <span className="rounded-lg bg-amber-50 p-3 text-xl">
                                    📋
                                </span>
                            </div>

                            <p className="mt-4 text-4xl font-bold text-amber-600">
                                {studentLoading ? "..." : statistics.pendingCount}
                            </p>

                            <p className="mt-2 text-xs text-slate-400">
                                Awaiting admin review
                            </p>
                        </div>

                        {/* Active Students */}
                        <div className="rounded-2xl border border-green-100 bg-white p-6 shadow-sm">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-slate-500">
                                    Active Students
                                </p>

                                <span className="rounded-lg bg-green-50 p-3 text-xl">
                                    ✓
                                </span>
                            </div>

                            <p className="mt-4 text-4xl font-bold text-green-600">
                                {studentLoading ? "..." : statistics.activeCount}
                            </p>

                            <p className="mt-2 text-xs text-slate-400">
                                Approved student accounts
                            </p>
                        </div>

                        {/* Rejected Students */}
                        <div className="rounded-2xl border border-red-100 bg-white p-6 shadow-sm">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-slate-500">
                                    Rejected Applications
                                </p>

                                <span className="rounded-lg bg-red-50 p-3 text-xl">
                                    ✕
                                </span>
                            </div>

                            <p className="mt-4 text-4xl font-bold text-red-600">
                                {studentLoading ? "..." : statistics.rejectedCount}
                            </p>

                            <p className="mt-2 text-xs text-slate-400">
                                Rejected student accounts
                            </p>
                        </div>

                    </div>

                    {/* Error */}
                    {error && (
                        <div className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            <p>{error}</p>

                            <button
                                onClick={() => setError("")}
                                className="font-bold"
                            >
                                ✕
                            </button>
                        </div>
                    )}

                    {/* Verification Section */}
                    <section
                        id="verifications"
                        className="mb-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-6">
                            <div>
                                <h3 className="text-xl font-bold text-slate-800">
                                    Student Verifications
                                </h3>

                                <p className="mt-1 text-sm text-slate-500">
                                    Review submitted college ID documents.
                                </p>
                            </div>

                            <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700">
                                {verifications.length} Pending
                            </span>
                        </div>

                        {loading ? (
                            <div className="p-12 text-center">
                                <p className="font-medium text-slate-600">
                                    Loading applications...
                                </p>

                                <p className="mt-2 text-sm text-slate-400">
                                    Please wait.
                                </p>
                            </div>
                        ) : verifications.length === 0 ? (
                            <div className="p-12 text-center">
                                <div className="text-5xl">📭</div>

                                <h4 className="mt-4 text-lg font-bold text-slate-700">
                                    No Pending Applications
                                </h4>

                                <p className="mt-2 text-sm text-slate-500">
                                    There are currently no student applications waiting for review.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[850px] text-left">
                                    <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-6 py-4">Student</th>
                                            <th className="px-6 py-4">Enrollment</th>
                                            <th className="px-6 py-4">Department</th>
                                            <th className="px-6 py-4">Submitted</th>
                                            <th className="px-6 py-4">Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {verifications.map((student) => (
                                            <tr
                                                key={student.verificationId}
                                                className="border-t border-slate-100 transition hover:bg-slate-50"
                                            >
                                                <td className="px-6 py-5">
                                                    <p className="font-semibold text-slate-800">
                                                        {student.fullName}
                                                    </p>

                                                    <p className="mt-1 text-xs text-slate-400">
                                                        Student Applicant
                                                    </p>
                                                </td>

                                                <td className="px-6 py-5 text-sm text-slate-600">
                                                    {student.enrollmentNumber}
                                                </td>

                                                <td className="px-6 py-5 text-sm text-slate-600">
                                                    {student.department || "Not provided"}
                                                </td>

                                                <td className="px-6 py-5 text-sm text-slate-500">
                                                    {student.submittedAt
                                                        ? new Date(student.submittedAt).toLocaleDateString()
                                                        : "Not available"}
                                                </td>

                                                <td className="px-6 py-5">
                                                    <div className="flex flex-wrap gap-2">

                                                        <button
                                                            disabled={documentLoadingId === student.verificationId}
                                                            onClick={() => handleViewDocument(student)}
                                                            className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                                                        >
                                                            {documentLoadingId === student.verificationId
                                                                ? "Opening..."
                                                                : "View ID"}
                                                        </button>

                                                        <button
                                                            disabled={processingId === student.verificationId}
                                                            onClick={() => handleApprove(student.verificationId)}
                                                            className="rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                                                        >
                                                            Approve
                                                        </button>

                                                        <button
                                                            disabled={processingId === student.verificationId}
                                                            onClick={() => handleReject(student.verificationId)}
                                                            className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                                                        >
                                                            Reject
                                                        </button>

                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>

                    {/* Student Management Section */}
                    <section
                        id="student-management"
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-6">
                            <div>
                                <h3 className="text-xl font-bold text-slate-800">
                                    Student Management
                                </h3>

                                <p className="mt-1 text-sm text-slate-500">
                                    View all registered student accounts and their current status.
                                </p>
                            </div>

                            <span className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
                                {statistics.totalStudents} Students
                            </span>
                        </div>

                        {/* Search and Filters */}
                        <form
                            onSubmit={handleSearch}
                            className="flex flex-col gap-4 border-b border-slate-100 p-6 sm:flex-row"
                        >
                            {/* Search */}
                            <input
                                type="text"
                                placeholder="Search by student name or enrollment number..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 sm:flex-1"
                            />

                            <button
                                type="submit"
                                disabled={studentLoading}
                                className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                                Search
                            </button>

                            {/* Status Filter */}
                            <select
                                value={statusFilter}
                                onChange={handleStatusChange}
                                disabled={studentLoading}
                                className="rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                            >
                                <option value="all">All Students</option>
                                <option value="pending">Pending</option>
                                <option value="active">Active</option>
                                <option value="rejected">Rejected</option>
                            </select>
                        </form>

                        {/* Student Table */}
                        {studentLoading ? (
                            <div className="p-12 text-center text-slate-500">
                                Loading student accounts...
                            </div>
                        ) : students.length === 0 ? (
                            <div className="p-12 text-center">
                                <div className="text-5xl">👥</div>

                                <h4 className="mt-4 text-lg font-bold text-slate-700">
                                    No Student Accounts Found
                                </h4>

                                <p className="mt-2 text-sm text-slate-500">
                                    Try changing your search or status filter.
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full min-w-[1000px] text-left">
                                    <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-6 py-4">Student</th>
                                            <th className="px-6 py-4">Enrollment</th>
                                            <th className="px-6 py-4">Department</th>
                                            <th className="px-6 py-4">Academic Year</th>
                                            <th className="px-6 py-4">Semester</th>
                                            <th className="px-6 py-4">Status</th>
                                            <th className="px-6 py-4">Actions</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {students.map((student) => (
                                            <tr
                                                key={student.userId}
                                                className="border-t border-slate-100 transition hover:bg-slate-50"
                                            >
                                                <td className="px-6 py-5">
                                                    <div className="flex items-center gap-3">
                                                        {student.profilePhoto ? (
                                                            <img
                                                                src={student.profilePhoto}
                                                                alt={student.fullName}
                                                                className="h-10 w-10 rounded-full object-cover"
                                                            />
                                                        ) : (
                                                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 font-bold text-blue-600">
                                                                {student.fullName?.charAt(0)?.toUpperCase() || "S"}
                                                            </div>
                                                        )}

                                                        <div>
                                                            <p className="font-semibold text-slate-800">
                                                                {student.fullName || "Name not provided"}
                                                            </p>

                                                            <p className="mt-1 text-xs text-slate-400">
                                                                {student.branch || "Branch not provided"}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-6 py-5 text-sm text-slate-600">
                                                    {student.enrollmentNumber}
                                                </td>

                                                <td className="px-6 py-5 text-sm text-slate-600">
                                                    {student.department || "Not provided"}
                                                </td>

                                                <td className="px-6 py-5 text-sm text-slate-600">
                                                    {student.academicYear || "—"}
                                                </td>

                                                <td className="px-6 py-5 text-sm text-slate-600">
                                                    {student.semester || "—"}
                                                </td>

                                                <td className="px-6 py-5">
                                                    <span
                                                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                                                            student.accountStatus === "active"
                                                                ? "bg-green-50 text-green-700"
                                                                : student.accountStatus === "pending"
                                                                ? "bg-amber-50 text-amber-700"
                                                                : "bg-red-50 text-red-700"
                                                        }`}
                                                    >
                                                        {student.accountStatus?.toUpperCase() || "UNKNOWN"}
                                                    </span>
                                                </td>

                                                <td className="px-6 py-5">
                                                    <button
    onClick={() => handleViewProfile(student)}
    className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
>
    View Profile
</button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Pagination */}
                        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 p-6">
                            <p className="text-sm text-slate-500">
                                Page {currentPage} of {totalPages}
                            </p>

                            <div className="flex gap-2">
                                <button
                                    disabled={currentPage <= 1 || studentLoading}
                                    onClick={() =>
                                        fetchStudentManagement(
                                            currentPage - 1,
                                            statusFilter,
                                            searchTerm
                                        )
                                    }
                                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Previous
                                </button>

                                <button
                                    disabled={currentPage >= totalPages || studentLoading}
                                    onClick={() =>
                                        fetchStudentManagement(
                                            currentPage + 1,
                                            statusFilter,
                                            searchTerm
                                        )
                                    }
                                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    </section>

                    <p className="mt-6 text-center text-xs text-slate-400">
                        VibeMeta Administration Portal
                    </p>
                </main>
            </div>

            
{/* Complete Student Profile Details Modal */}
{selectedManagedStudent && (
    <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        onClick={closeProfileModal}
    >
        <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
        >
            {/* Header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-6">
                <div>
                    <h3 className="text-xl font-bold text-slate-800">
                        Complete Student Profile
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                        Student account information
                    </p>
                </div>

                <button
                    onClick={closeProfileModal}
                    className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200"
                >
                    Close ✕
                </button>
            </div>

            {/* Loading */}
            {profileLoading && (
                <div className="p-12 text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />

                    <p className="mt-4 font-medium text-slate-600">
                        Loading complete student profile...
                    </p>
                </div>
            )}

            {/* Error */}
            {!profileLoading && profileError && (
                <div className="m-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {profileError}
                </div>
            )}

            {/* Profile Details */}
            {!profileLoading && profileDetails && (
                <div className="space-y-7 p-6">

                    {/* Profile Header */}
                    <div className="flex flex-col items-center gap-4 border-b border-slate-100 pb-6 sm:flex-row">
                        {profileDetails.profilePhoto ? (
                            <img
                                src={profileDetails.profilePhoto}
                                alt={profileDetails.fullName}
                                className="h-24 w-24 rounded-full border-4 border-blue-50 object-cover"
                            />
                        ) : (
                            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-blue-50 text-3xl font-bold text-blue-600">
                                {profileDetails.fullName?.charAt(0)?.toUpperCase() || "S"}
                            </div>
                        )}

                        <div className="text-center sm:text-left">
                            <h4 className="text-2xl font-bold text-slate-800">
                                {profileDetails.fullName || "Name not provided"}
                            </h4>

                            <p className="mt-1 text-sm text-slate-500">
                                {profileDetails.enrollmentNumber}
                            </p>

                            <span
                                className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                                    profileDetails.accountStatus === "active"
                                        ? "bg-green-50 text-green-700"
                                        : profileDetails.accountStatus === "pending"
                                        ? "bg-amber-50 text-amber-700"
                                        : "bg-red-50 text-red-700"
                                }`}
                            >
                                {profileDetails.accountStatus?.toUpperCase()}
                            </span>
                        </div>
                    </div>

                    {/* Bio */}
                    <section>
                        <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
                            About Student
                        </h4>

                        <div className="rounded-xl bg-slate-50 p-4">
                            <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                                {profileDetails.bio || "No bio added yet."}
                            </p>
                        </div>
                    </section>

                    {/* Academic Information */}
                    <section>
                        <h4 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500">
                            Academic Information
                        </h4>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {[
                                ["Department", profileDetails.department],
                                ["Branch", profileDetails.branch],
                                ["Academic Year", profileDetails.academicYear],
                                ["Semester", profileDetails.semester],
                                ["Enrollment Number", profileDetails.enrollmentNumber],
                                ["Account Status", profileDetails.accountStatus]
                            ].map(([label, value]) => (
                                <div
                                    key={label}
                                    className="rounded-xl bg-slate-50 p-4"
                                >
                                    <p className="text-xs text-slate-500">
                                        {label}
                                    </p>

                                    <p className="mt-1 break-words font-semibold text-slate-800">
                                        {value || "Not provided"}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Skills */}
                    <section>
                        <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
                            Skills
                        </h4>

                        <div className="flex flex-wrap gap-2">
                            {profileDetails.skills?.length > 0 ? (
                                profileDetails.skills.map((skill, index) => (
                                    <span
                                        key={index}
                                        className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700"
                                    >
                                        {typeof skill === "string"
                                            ? skill
                                            : skill.name || JSON.stringify(skill)}
                                    </span>
                                ))
                            ) : (
                                <p className="text-sm text-slate-400">
                                    No skills added yet.
                                </p>
                            )}
                        </div>
                    </section>

                    {/* Interests */}
                    <section>
                        <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
                            Interests
                        </h4>

                        <div className="flex flex-wrap gap-2">
                            {profileDetails.interests?.length > 0 ? (
                                profileDetails.interests.map((interest, index) => (
                                    <span
                                        key={index}
                                        className="rounded-lg bg-purple-50 px-3 py-2 text-sm font-medium text-purple-700"
                                    >
                                        {typeof interest === "string"
                                            ? interest
                                            : interest.name || JSON.stringify(interest)}
                                    </span>
                                ))
                            ) : (
                                <p className="text-sm text-slate-400">
                                    No interests added yet.
                                </p>
                            )}
                        </div>
                    </section>

                    {/* Projects */}
                    <section>
                        <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
                            Projects
                        </h4>

                        {profileDetails.projects?.length > 0 ? (
                            <div className="space-y-3">
                                {profileDetails.projects.map((project, index) => (
                                    <div
                                        key={index}
                                        className="rounded-xl border border-slate-200 p-4"
                                    >
                                        <h5 className="font-semibold text-slate-800">
                                            {typeof project === "string"
                                                ? project
                                                : project.title || project.name || `Project ${index + 1}`}
                                        </h5>

                                        {typeof project === "object" && (
                                            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
                                                {project.description || "No description provided."}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400">
                                No projects added yet.
                            </p>
                        )}
                    </section>

                    {/* Achievements */}
                    <section>
                        <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
                            Achievements
                        </h4>

                        {profileDetails.achievements?.length > 0 ? (
                            <div className="space-y-3">
                                {profileDetails.achievements.map((achievement, index) => (
                                    <div
                                        key={index}
                                        className="rounded-xl border border-slate-200 p-4"
                                    >
                                        <p className="font-semibold text-slate-800">
                                            {typeof achievement === "string"
                                                ? achievement
                                                : achievement.title || achievement.name || `Achievement ${index + 1}`}
                                        </p>

                                        {typeof achievement === "object" && (
                                            <p className="mt-2 text-sm text-slate-600">
                                                {achievement.description || ""}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400">
                                No achievements added yet.
                            </p>
                        )}
                    </section>

                    {/* Registration Information */}
                    <section className="border-t border-slate-100 pt-5">
                        <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
                            Account Information
                        </h4>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="rounded-xl bg-slate-50 p-4">
                                <p className="text-xs text-slate-500">
                                    Registered At
                                </p>

                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                    {profileDetails.registeredAt
                                        ? new Date(profileDetails.registeredAt).toLocaleString()
                                        : "Not available"}
                                </p>
                            </div>

                            <div className="rounded-xl bg-slate-50 p-4">
                                <p className="text-xs text-slate-500">
                                    Profile Last Updated
                                </p>

                                <p className="mt-1 text-sm font-semibold text-slate-800">
                                    {profileDetails.profileUpdatedAt
                                        ? new Date(profileDetails.profileUpdatedAt).toLocaleString()
                                        : "Not available"}
                                </p>
                            </div>
                        </div>
                    </section>

                </div>
            )}

        </div>
    </div>
)}

            {/* Document Preview Modal */}
            {selectedStudent && documentUrl && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">

                    <div className="flex max-h-[95vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

                        <div className="flex items-center justify-between border-b border-slate-200 p-5">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">
                                    College ID Verification
                                </h3>

                                <p className="mt-1 text-sm text-slate-500">
                                    {selectedStudent.fullName} · {selectedStudent.enrollmentNumber}
                                </p>
                            </div>

                            <button
                                onClick={closeDocument}
                                className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-200"
                            >
                                Close ✕
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 bg-slate-100 p-3">
                            <iframe
                                src={documentUrl}
                                title="College ID Document"
                                className="h-[65vh] w-full rounded-lg border border-slate-200 bg-white"
                            />
                        </div>

                        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 p-5">

                            <button
                                disabled={processingId === selectedStudent.verificationId}
                                onClick={() => handleReject(selectedStudent.verificationId)}
                                className="rounded-lg bg-red-50 px-5 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                            >
                                Reject Application
                            </button>

                            <button
                                disabled={processingId === selectedStudent.verificationId}
                                onClick={() => handleApprove(selectedStudent.verificationId)}
                                className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                            >
                                Approve Student
                            </button>

                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default AdminDashboard;
