
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

function ResubmitVerification() {
    const navigate = useNavigate();

    const [document, setDocument] = useState(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    // Check resubmission session
    useEffect(() => {
        const token = sessionStorage.getItem(
            "vibemeta_resubmission_token"
        );

        if (!token) {
            setError(
                "Your resubmission session has expired. Redirecting to login..."
            );

            const redirectTimer = setTimeout(() => {
                navigate("/login", { replace: true });
            }, 2000);

            return () => clearTimeout(redirectTimer);
        }
    }, [navigate]);

    // Handle document selection
    const handleFileChange = (e) => {
        setError("");
        setSuccess("");

        const file = e.target.files?.[0];

        if (!file) {
            setDocument(null);
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "application/pdf"
        ];

        if (!allowedTypes.includes(file.type)) {
            setError(
                "Only JPG, PNG, WEBP and PDF files are allowed."
            );

            setDocument(null);
            e.target.value = "";
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("File size must not exceed 5 MB.");

            setDocument(null);
            e.target.value = "";
            return;
        }

        setDocument(file);
    };

    // Submit verification document
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");

        const token = sessionStorage.getItem(
            "vibemeta_resubmission_token"
        );

        if (!token) {
            setError(
                "Your resubmission session has expired. Please login again."
            );

            setTimeout(() => {
                navigate("/login", { replace: true });
            }, 2000);

            return;
        }

        if (!document) {
            setError("Please select your college ID document.");
            return;
        }

        const formData = new FormData();

        formData.append(
            "verificationDocument",
            document
        );

        try {
            setLoading(true);

            const response = await api.post(
                "/students/verification/resubmit",
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            setSuccess(
                response.data.message ||
                "Verification resubmitted successfully."
            );

            // Clear temporary token after success
            sessionStorage.removeItem(
                "vibemeta_resubmission_token"
            );

            setDocument(null);

        } catch (err) {
            const status = err.response?.status;

            setError(
                err.response?.data?.message ||
                "Unable to resubmit verification. Please try again."
            );

            if (status === 401 || status === 403) {
                sessionStorage.removeItem(
                    "vibemeta_resubmission_token"
                );

                setTimeout(() => {
                    navigate("/login", { replace: true });
                }, 2000);
            }

        } finally {
            setLoading(false);
        }
    };

    // Render page
    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-10">

            <div className="w-full max-w-lg rounded-2xl bg-white p-8 shadow-lg border border-slate-100">

                {/* Header */}
                <div className="text-center mb-8">

                    <h1 className="text-3xl font-bold text-blue-600">
                        VibeMeta
                    </h1>

                    <p className="mt-2 text-slate-500">
                        Connect Beyond Classrooms
                    </p>

                    <h2 className="mt-6 text-2xl font-semibold text-slate-800">
                        Resubmit College ID
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        Upload a corrected college ID document for verification.
                    </p>

                </div>

                {/* Error Message */}
                {error && (
                    <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {/* Success Message */}
                {success && (
                    <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">

                        <p className="font-semibold">
                            Submission Successful
                        </p>

                        <p className="mt-1">
                            {success}
                        </p>

                        <p className="mt-2 text-xs">
                            Your account is now awaiting admin approval.
                        </p>

                    </div>
                )}

                {/* Upload Form */}
                {!success && (
                    <form
                        onSubmit={handleSubmit}
                        className="space-y-6"
                    >

                        <div>

                            <label className="mb-2 block text-sm font-medium text-slate-700">
                                College ID Document
                            </label>

                            <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp,.pdf"
                                onChange={handleFileChange}
                                disabled={loading}
                                className="w-full rounded-lg border border-slate-300 p-3 text-sm disabled:opacity-50"
                            />

                            <p className="mt-2 text-xs text-slate-500">
                                Accepted formats: JPG, PNG, WEBP, PDF.
                                Maximum size: 5 MB.
                            </p>

                            {document && (
                                <p className="mt-2 text-sm text-blue-600">
                                    Selected: {document.name}
                                </p>
                            )}

                        </div>

                        <button
                            type="submit"
                            disabled={loading || !document}
                            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {loading
                                ? "Submitting..."
                                : "Resubmit for Verification"}
                        </button>

                    </form>
                )}

                {/* Footer */}
                <div className="mt-6 text-center">

                    <Link
                        to="/login"
                        onClick={() => {
                            sessionStorage.removeItem(
                                "vibemeta_resubmission_token"
                            );
                        }}
                        className="text-sm font-semibold text-blue-600 hover:underline"
                    >
                        Back to Login
                    </Link>

                </div>

            </div>

        </div>
    );
}

export default ResubmitVerification;
