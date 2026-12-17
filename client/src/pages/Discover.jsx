
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function Discover() {
    const [students, setStudents] = useState([]);
    const [photoUrls, setPhotoUrls] = useState({});

    const [filters, setFilters] = useState({
        search: "",
        department: "",
        branch: "",
        skill: "",
        interest: "",
        academicYear: ""
    });

    const [appliedFilters, setAppliedFilters] = useState({});
    const [page, setPage] = useState(1);
    const limit = 9;

    const [pagination, setPagination] = useState({
        totalStudents: 0,
        totalPages: 0,
        currentPage: 1
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Fetch students
    useEffect(() => {
        let cancelled = false;

        const fetchStudents = async () => {
            try {
                setLoading(true);
                setError("");

                const response = await api.get("/students/discover", {
                    params: {
                        ...appliedFilters,
                        page,
                        limit
                    }
                });
                console.log("DISCOVER API RESPONSE:", response.data);
console.log("TOTAL STUDENTS:", response.data.pagination?.totalStudents);
console.log("STUDENTS RECEIVED:", response.data.students);

                if (cancelled) return;

                setStudents(response.data.students || []);

                setPagination(
                    response.data.pagination || {
                        totalStudents: 0,
                        totalPages: 0,
                        currentPage: 1
                    }
                );
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load students."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        fetchStudents();

        return () => {
            cancelled = true;
        };
    }, [appliedFilters, page]);

    // Load student photos
    useEffect(() => {
        let cancelled = false;
        const objectUrls = [];

        const loadPhotos = async () => {
            const entries = await Promise.all(
                students.map(async (student) => {
                    if (!student.profilePhoto) return null;

                    try {
                        const response = await api.get(
                            `/students/profile/photo/${encodeURIComponent(
                                student.profilePhoto
                            )}`,
                            { responseType: "blob" }
                        );

                        if (cancelled) return null;

                        const url = URL.createObjectURL(response.data);
                        objectUrls.push(url);

                        return [student._id, url];
                    } catch {
                        return null;
                    }
                })
            );

            if (!cancelled) {
                setPhotoUrls(
                    Object.fromEntries(entries.filter(Boolean))
                );
            }
        };

        setPhotoUrls({});

        if (students.length > 0) {
            loadPhotos();
        }

        return () => {
            cancelled = true;
            objectUrls.forEach((url) => URL.revokeObjectURL(url));
        };
    }, [students]);

    // Handle filter input
    const handleChange = (e) => {
        const { name, value } = e.target;

        setFilters((prev) => ({
            ...prev,
            [name]: value
        }));
    };

    // Apply filters
    const handleSearch = (e) => {
        e.preventDefault();

        const cleanedFilters = Object.fromEntries(
            Object.entries(filters)
                .map(([key, value]) => [key, value.trim()])
                .filter(([key, value]) => value !== "")
        );

        setPage(1);
        setAppliedFilters(cleanedFilters);
    };

    // Clear filters
    const handleClear = () => {
        const emptyFilters = {
            search: "",
            department: "",
            branch: "",
            skill: "",
            interest: "",
            academicYear: ""
        };

        setFilters(emptyFilters);
        setAppliedFilters({});
        setPage(1);
    };

    // Retry fetching students
    const handleRetry = () => {
        setAppliedFilters((prev) => ({ ...prev }));
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="mx-auto max-w-7xl px-5 py-8">

                <Link
                    to="/dashboard"
                    className="text-sm font-medium text-blue-600 hover:underline"
                >
                    ← Back to Dashboard
                </Link>

                <div className="mt-5 mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">
                        Discover Students
                    </h1>

                    <p className="mt-2 text-gray-600">
                        Find students, explore skills and build connections.
                    </p>
                </div>

                {/* Search and Filters */}
                <form
                    onSubmit={handleSearch}
                    className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
                >
                    <h2 className="mb-5 text-lg font-semibold text-gray-900">
                        Search & Filters
                    </h2>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                        {[
                            ["search", "Search", "Name, branch, skills..."],
                            ["department", "Department", "Enter department"],
                            ["branch", "Branch", "Enter branch"],
                            ["skill", "Skill", "e.g. Python"],
                            ["interest", "Interest", "e.g. AI"]
                        ].map(([name, label, placeholder]) => (
                            <div key={name}>
                                <label className="mb-2 block text-sm font-medium text-gray-700">
                                    {label}
                                </label>

                                <input
                                    name={name}
                                    value={filters[name]}
                                    onChange={handleChange}
                                    placeholder={placeholder}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>
                        ))}

                        <div>
                            <label className="mb-2 block text-sm font-medium text-gray-700">
                                Academic Year
                            </label>

                            <select
                                name="academicYear"
                                value={filters.academicYear}
                                onChange={handleChange}
                                className="w-full rounded-lg border border-gray-300 px-3 py-3 outline-none focus:border-blue-500"
                            >
                                <option value="">All Years</option>

                                {[1, 2, 3, 4, 5, 6].map((year) => (
                                    <option key={year} value={year}>
                                        Year {year}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-3">
                        <button
                            type="submit"
                            className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
                        >
                            Apply Filters
                        </button>

                        <button
                            type="button"
                            onClick={handleClear}
                            className="rounded-lg border border-gray-300 px-6 py-3 font-medium text-gray-700 hover:bg-gray-50"
                        >
                            Clear Filters
                        </button>
                    </div>
                </form>

                {/* Results Header */}
                <div className="mb-5 flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-900">
                        Student Results
                    </h2>

                    <span className="text-sm text-gray-500">
                        {pagination.totalStudents} students found
                    </span>
                </div>

                {/* Loading */}
                {loading && (
                    <div className="rounded-xl bg-white p-10 text-center text-gray-500">
                        Loading students...
                    </div>
                )}

                {/* Error */}
                {!loading && error && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
                        <p className="text-red-600">{error}</p>

                        <button
                            type="button"
                            onClick={handleRetry}
                            className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-white"
                        >
                            Try Again
                        </button>
                    </div>
                )}

                {/* Empty State */}
                {!loading && !error && students.length === 0 && (
                    <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
                        <h3 className="text-lg font-semibold text-gray-800">
                            No Students Found
                        </h3>

                        <p className="mt-2 text-sm text-gray-500">
                            Try different search terms or filters.
                        </p>
                    </div>
                )}

                {/* Student Cards */}
                {!loading && !error && students.length > 0 && (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {students.map((student) => (
                            <div
                                key={student._id}
                                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm hover:shadow-md"
                            >
                                <div className="flex items-center gap-4">
                                    {photoUrls[student._id] ? (
                                        <img
                                            src={photoUrls[student._id]}
                                            alt={student.fullName}
                                            className="h-14 w-14 rounded-full object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-700">
                                            {student.fullName?.charAt(0)?.toUpperCase() || "S"}
                                        </div>
                                    )}

                                    <div className="min-w-0">
                                        <h3 className="truncate font-semibold text-gray-900">
                                            {student.fullName}
                                        </h3>

                                        <p className="text-sm text-gray-500">
                                            {student.branch || "Branch hidden"}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-5 space-y-2 text-sm text-gray-600">
                                    <p>
                                        <strong>Department:</strong>{" "}
                                        {student.department || "Not shared"}
                                    </p>

                                    <p>
                                        <strong>Academic Year:</strong>{" "}
                                        {student.academicYear || "Not shared"}
                                    </p>
                                </div>

                                <div className="mt-4">
                                    <p className="mb-2 text-sm font-semibold text-gray-700">
                                        Skills
                                    </p>

                                    <div className="flex flex-wrap gap-2">
                                        {(student.skills || [])
                                            .slice(0, 4)
                                            .map((skill, index) => (
                                                <span
                                                    key={index}
                                                    className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700"
                                                >
                                                    {skill}
                                                </span>
                                            ))}
                                    </div>
                                </div>

                                <Link
                                    to={`/students/${student._id}`}
                                    className="mt-5 block rounded-lg bg-blue-600 py-3 text-center text-sm font-medium text-white hover:bg-blue-700"
                                >
                                    View Profile
                                </Link>
                            </div>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {!loading && !error && pagination.totalPages > 1 && (
                    <div className="mt-8 flex items-center justify-center gap-4">
                        <button
                            disabled={page <= 1}
                            onClick={() => setPage((prev) => prev - 1)}
                            className="rounded-lg border border-gray-300 px-5 py-2 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Previous
                        </button>

                        <span className="text-sm font-medium text-gray-700">
                            Page {pagination.currentPage} of {pagination.totalPages}
                        </span>

                        <button
                            disabled={page >= pagination.totalPages}
                            onClick={() => setPage((prev) => prev + 1)}
                            className="rounded-lg border border-gray-300 px-5 py-2 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Next
                        </button>
                    </div>
                )}

            </div>
        </div>
    );
}

export default Discover;
