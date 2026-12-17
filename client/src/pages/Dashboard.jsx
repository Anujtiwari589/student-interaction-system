import NotificationBell from "../components/NotificationBell";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { logout } from "../redux/authSlice";

function Dashboard() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const user = useSelector((state) => state.auth.user);

    const handleLogout = () => {
        sessionStorage.removeItem("vibemeta_token");
        dispatch(logout());
        navigate("/login", { replace: true });
    };

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Navbar */}
            <nav className="border-b border-slate-200 bg-white px-6 py-4">
                <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
                    <h1
                        onClick={() => navigate("/dashboard")}
                        className="cursor-pointer text-2xl font-bold text-blue-600"
                    >
                        VibeMeta
                    </h1>

                    <div className="flex flex-wrap items-center gap-3">
                        <button
                            onClick={() => navigate("/posts")}
                            className="text-sm font-medium text-slate-600 hover:text-blue-600"
                        >
                            Posts
                        </button>

                        <button
                            onClick={() => navigate("/connections")}
                            className="text-sm font-medium text-slate-600 hover:text-blue-600"
                        >
                            Connections
                        </button>

                        <button
                            onClick={() => navigate("/messages")}
                            className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-100"
                        >
                            Messages
                        </button>

                        {/* Notifications */}
                       <NotificationBell />

                        <button
                            onClick={handleLogout}
                            className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
                        >
                            Logout
                        </button>
                    </div>
                </div>
            </nav>

            {/* Main Content */}
            <main className="mx-auto max-w-7xl px-6 py-10">
                <div className="mb-10">
                    <h2 className="text-3xl font-bold text-slate-800">
                        Welcome to VibeMeta!
                    </h2>
                    <p className="mt-2 text-slate-500">
                        Your college community, all in one place.
                    </p>
                </div>

                {/* Student Information */}
                <div className="mb-8 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <h3 className="mb-4 text-lg font-semibold text-slate-800">
                        Account Information
                    </h3>

                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <div>
                            <p className="text-sm text-slate-500">
                                Enrollment Number
                            </p>
                            <p className="mt-1 font-semibold text-slate-800">
                                {user?.enrollmentNumber || "Not available"}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-slate-500">
                                Account Role
                            </p>
                            <p className="mt-1 font-semibold capitalize text-slate-800">
                                {user?.role || "Student"}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Dashboard Cards */}
                <h3 className="mb-5 text-xl font-semibold text-slate-800">
                    Explore VibeMeta
                </h3>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {/* My Profile */}
                    <button
                        onClick={() => navigate("/profile")}
                        className="rounded-2xl border border-slate-100 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                        <div className="mb-4 text-3xl">👤</div>
                        <h4 className="text-lg font-semibold text-slate-800">
                            My Profile
                        </h4>
                        <p className="mt-2 text-sm text-slate-500">
                            Manage your student profile, skills and interests.
                        </p>
                        <span className="mt-4 inline-block text-sm font-semibold text-blue-600">
                            View Profile →
                        </span>
                    </button>

                    {/* Discover Students */}
                    <button
                        onClick={() => navigate("/discover")}
                        className="rounded-2xl border border-slate-100 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                        <div className="mb-4 text-3xl">👥</div>
                        <h4 className="text-lg font-semibold text-slate-800">
                            Discover Students
                        </h4>
                        <p className="mt-2 text-sm text-slate-500">
                            Explore students, find new connections and discover skills.
                        </p>
                        <span className="mt-4 inline-block text-sm font-semibold text-blue-600">
                            Explore Students →
                        </span>
                    </button>

                    {/* Posts */}
                    <button
                        onClick={() => navigate("/posts")}
                        className="rounded-2xl border border-slate-100 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                        <div className="mb-4 text-3xl">📝</div>
                        <h4 className="text-lg font-semibold text-slate-800">
                            Posts & Feed
                        </h4>
                        <p className="mt-2 text-sm text-slate-500">
                            Share your thoughts and explore college posts.
                        </p>
                        <span className="mt-4 inline-block text-sm font-semibold text-blue-600">
                            Open Feed →
                        </span>
                    </button>

                    {/* Connections */}
                    <button
                        onClick={() => navigate("/connections")}
                        className="rounded-2xl border border-slate-100 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                        <div className="mb-4 text-3xl">🤝</div>
                        <h4 className="text-lg font-semibold text-slate-800">
                            My Connections
                        </h4>
                        <p className="mt-2 text-sm text-slate-500">
                            Manage requests and view your connections.
                        </p>
                        <span className="mt-4 inline-block text-sm font-semibold text-blue-600">
                            Open Connections →
                        </span>
                    </button>

                    {/* Messages */}
                    <button
                        onClick={() => navigate("/messages")}
                        className="rounded-2xl border border-slate-100 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                        <div className="mb-4 text-3xl">💬</div>
                        <h4 className="text-lg font-semibold text-slate-800">
                            Messages
                        </h4>
                        <p className="mt-2 text-sm text-slate-500">
                            Chat privately with connected students.
                        </p>
                        <span className="mt-4 inline-block text-sm font-semibold text-blue-600">
                            Open Messages →
                        </span>
                    </button>

                    {/* Notifications */}
                    <button
                        onClick={() => navigate("/notifications")}
                        className="rounded-2xl border border-slate-100 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                    >
                        <div className="mb-4 text-3xl">🔔</div>
                        <h4 className="text-lg font-semibold text-slate-800">
                            Notifications
                        </h4>
                        <p className="mt-2 text-sm text-slate-500">
                            Stay updated about connection requests, likes, comments and messages.
                        </p>
                        <span className="mt-4 inline-block text-sm font-semibold text-blue-600">
                            View Notifications →
                        </span>
                    </button>

                    {/* Settings */}
                    <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                        <div className="mb-4 text-3xl">⚙️</div>
                        <h4 className="text-lg font-semibold text-slate-800">
                            Settings
                        </h4>
                        <p className="mt-2 text-sm text-slate-500">
                            Manage your account and privacy preferences.
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
}

export default Dashboard;
