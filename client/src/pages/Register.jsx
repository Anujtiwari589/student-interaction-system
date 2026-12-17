
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import api from "../services/api";

function Register() {
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        enrollmentNumber: "",
        password: "",
        confirmPassword: "",
        fullName: "",
        department: "",
        branch: "",
        academicYear: "",
        semester: "",
        verificationDocument: null
    });

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData((previous) => ({
            ...previous,
            [e.target.name]: e.target.value
        }));
    };

    // College ID document selection
    const handleFileChange = (e) => {
        const file = e.target.files?.[0] || null;

        setError("");

        if (!file) {
            setFormData((previous) => ({
                ...previous,
                verificationDocument: null
            }));
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "application/pdf"
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Only JPG, PNG, WEBP and PDF files are allowed.");
            e.target.value = "";

            setFormData((previous) => ({
                ...previous,
                verificationDocument: null
            }));
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("College ID document must be smaller than 5 MB.");
            e.target.value = "";

            setFormData((previous) => ({
                ...previous,
                verificationDocument: null
            }));
            return;
        }

        setFormData((previous) => ({
            ...previous,
            verificationDocument: file
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (formData.password.length < 8) {
            setError("Password must contain at least 8 characters.");
            return;
        }

        if (!formData.verificationDocument) {
            setError("Please upload your college ID document.");
            return;
        }

        setLoading(true);

        try {
            const registrationData = new FormData();

            registrationData.append(
                "enrollmentNumber",
                formData.enrollmentNumber
            );

            registrationData.append("password", formData.password);
            registrationData.append("fullName", formData.fullName);
            registrationData.append("department", formData.department);
            registrationData.append("branch", formData.branch);
            registrationData.append("academicYear", formData.academicYear);
            registrationData.append("semester", formData.semester);

            registrationData.append(
                "verificationDocument",
                formData.verificationDocument
            );

            const response = await api.post(
                "/auth/register",
                registrationData
            );

            setSuccess(
                response.data.message ||
                "Registration successful! Your account is pending admin approval."
            );

            setTimeout(() => {
                navigate("/login");
            }, 2500);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Registration failed. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8">

            <div className="w-full max-w-2xl rounded-2xl border border-slate-100 bg-white p-8 shadow-lg">

                <div className="mb-8 text-center">
                    <h1 className="text-3xl font-bold text-blue-600">
                        VibeMeta
                    </h1>

                    <p className="mt-2 text-slate-500">
                        Connect Beyond Classrooms
                    </p>

                    <h2 className="mt-6 text-2xl font-semibold text-slate-800">
                        Create Your Account
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        Join your college community
                    </p>
                </div>

                {error && (
                    <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                        {success}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">

                    {/* Full Name */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Full Name
                        </label>

                        <input
                            type="text"
                            name="fullName"
                            value={formData.fullName}
                            onChange={handleChange}
                            placeholder="Enter your full name"
                            maxLength={60}
                            required
                            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    {/* Enrollment Number */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Enrollment Number
                        </label>

                        <input
                            type="text"
                            name="enrollmentNumber"
                            value={formData.enrollmentNumber}
                            onChange={handleChange}
                            placeholder="Enter enrollment number"
                            required
                            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    {/* Department and Branch */}
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Department
                            </label>

                            <input
                                type="text"
                                name="department"
                                value={formData.department}
                                onChange={handleChange}
                                placeholder="e.g. Engineering"
                                required
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Branch
                            </label>

                            <input
                                type="text"
                                name="branch"
                                value={formData.branch}
                                onChange={handleChange}
                                placeholder="e.g. Computer Science"
                                required
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                    </div>

                    {/* Academic Year and Semester */}
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Academic Year
                            </label>

                            <select
                                name="academicYear"
                                value={formData.academicYear}
                                onChange={handleChange}
                                required
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                            >
                                <option value="">Select year</option>

                                {[1, 2, 3, 4, 5, 6].map((year) => (
                                    <option key={year} value={year}>
                                        Year {year}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                Semester
                            </label>

                            <select
                                name="semester"
                                value={formData.semester}
                                onChange={handleChange}
                                required
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                            >
                                <option value="">Select semester</option>

                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((semester) => (
                                    <option key={semester} value={semester}>
                                        Semester {semester}
                                    </option>
                                ))}
                            </select>
                        </div>

                    </div>

                    {/* College ID Verification Document */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            College ID Verification Document
                        </label>

                        <input
                            type="file"
                            name="verificationDocument"
                            accept=".jpg,.jpeg,.png,.webp,.pdf"
                            onChange={handleFileChange}
                            required
                            className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                        />

                        <p className="mt-2 text-xs text-slate-500">
                            Upload your college ID card.
                            JPG, PNG, WEBP or PDF. Maximum 5 MB.
                        </p>

                        {formData.verificationDocument && (
                            <p className="mt-2 text-sm font-medium text-green-700">
                                Selected: {formData.verificationDocument.name}
                            </p>
                        )}
                    </div>

                    {/* Password */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Password
                        </label>

                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Minimum 8 characters"
                            minLength={8}
                            required
                            autoComplete="new-password"
                            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    {/* Confirm Password */}
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Confirm Password
                        </label>

                        <input
                            type="password"
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            placeholder="Re-enter your password"
                            minLength={8}
                            required
                            autoComplete="new-password"
                            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? "Creating Account..." : "Create Account"}
                    </button>

                </form>

                <p className="mt-6 text-center text-sm text-slate-600">
                    Already have an account?{" "}
                    <Link
                        to="/login"
                        className="font-semibold text-blue-600 hover:underline"
                    >
                        Login
                    </Link>
                </p>

            </div>
        </div>
    );
}

export default Register;
