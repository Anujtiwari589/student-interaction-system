
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";

import api from "../services/api";
import { setCredentials, logout } from "../redux/authSlice";

function Login() {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const [formData, setFormData] = useState({
        enrollmentNumber: "",
        password: ""
    });

    const [error, setError] = useState("");
    const [accountStatus, setAccountStatus] = useState("");
    const [rejectionReason, setRejectionReason] = useState("");
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setAccountStatus("");
        setRejectionReason("");
        setLoading(true);
        

        // Remove any previously stored restricted token
        sessionStorage.removeItem("vibemeta_token");

        try {
            const response = await api.post("/auth/login", {
                enrollmentNumber: formData.enrollmentNumber.trim(),
                password: formData.password
            });

            const data = response.data;

            // Rejected student: restricted resubmission access only
            if (data.accountStatus === "rejected") {
                if (!data.resubmissionToken) {
                    setError(
                        "Resubmission token was not received. Please try again."
                    );
                    return;
                }

                sessionStorage.setItem(
                    "vibemeta_resubmission_token",
                    data.resubmissionToken
                );

                setAccountStatus("rejected");
                setError(data.message);
                setRejectionReason(data.rejectionReason || "");

                return;
            }

            // Normal active account login
            const { token, user } = data;

            if (!token || !user) {
                setError("Invalid login response from server.");
                return;
            }

            sessionStorage.removeItem("vibemeta_resubmission_token");

            sessionStorage.setItem("vibemeta_token", token);

            dispatch(setCredentials({
                token,
                user
            }));

            if (user.role === "admin") {
                navigate("/admin", { replace: true });
            } else {
                navigate("/dashboard", { replace: true });
            }

        } catch (err) {
            const data = err.response?.data;

            if (data?.accountStatus === "pending") {
                setAccountStatus("pending");
                setError(data.message);

            } else if (data?.accountStatus === "rejected") {
                setAccountStatus("rejected");
                setError(data.message);
                setRejectionReason(data.rejectionReason || "");

                if (data.resubmissionToken) {
                    sessionStorage.setItem(
                        "vibemeta_resubmission_token",
                        data.resubmissionToken
                    );
                }

            } else {
                setError(
                    data?.message ||
                    "Login failed. Please try again."
                );
            }

        } finally {
            setLoading(false);
        }
    };

    const handleResubmission = () => {
        navigate("/resubmit-verification");
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8">
            <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg border border-slate-100">

                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-blue-600">
                        VibeMeta
                    </h1>

                    <p className="mt-2 text-slate-500">
                        Connect Beyond Classrooms
                    </p>

                    <h2 className="mt-6 text-2xl font-semibold text-slate-800">
                        Welcome Back
                    </h2>

                    <p className="mt-2 text-sm text-slate-500">
                        Login using your college enrollment number
                    </p>
                </div>

                {error && (
                    <div
                        className={`mb-5 rounded-lg p-4 text-sm ${
                            accountStatus === "rejected"
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : accountStatus === "pending"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-red-50 text-red-600"
                        }`}
                    >
                        <p className="font-semibold">
                            {accountStatus === "pending"
                                ? "Verification Pending"
                                : accountStatus === "rejected"
                                ? "Verification Rejected"
                                : "Login Failed"}
                        </p>

                        <p className="mt-1">
                            {error}
                        </p>

                        {accountStatus === "rejected" && rejectionReason && (
                            <div className="mt-3 rounded-md bg-white p-3 border border-red-200">
                                <p className="font-semibold">
                                    Rejection Reason:
                                </p>

                                <p className="mt-1">
                                    {rejectionReason}
                                </p>
                            </div>
                        )}

                        {accountStatus === "rejected" && (
                            <button
                                type="button"
                                onClick={handleResubmission}
                                className="mt-4 w-full rounded-lg bg-blue-600 py-2.5 font-semibold text-white hover:bg-blue-700 transition"
                            >
                                Resubmit College ID
                            </button>
                        )}

                        {accountStatus === "pending" && (
                            <p className="mt-2 text-xs">
                                Please wait until the college administrator
                                completes your verification.
                            </p>
                        )}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">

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
                            autoComplete="username"
                            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Password
                        </label>

                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="Enter password"
                            required
                            autoComplete="current-password"
                            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? "Logging in..." : "Login"}
                    </button>

                </form>

                <p className="mt-6 text-center text-sm text-slate-600">
                    Don't have an account?{" "}
                    <Link
                        to="/register"
                        className="font-semibold text-blue-600 hover:underline"
                    >
                        Register
                    </Link>
                </p>

            </div>
        </div>
    );
}

export default Login;
