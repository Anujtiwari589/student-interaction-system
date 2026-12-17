
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

function Profile() {
    const [profile, setProfile] = useState(null);

    const [formData, setFormData] = useState({
        fullName: "",
        bio: "",
        department: "",
        branch: "",
        academicYear: "",
        semester: "",
        skills: "",
        interests: ""
    });

    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [photoFile, setPhotoFile] = useState(null);
    const [photoUrl, setPhotoUrl] = useState("");
    const [photoUploading, setPhotoUploading] = useState(false);

    const [privacySettings, setPrivacySettings] = useState({
    profileVisibility: "public",
    showAcademicDetails: true,
    allowDiscovery: true
});

const [privacySaving, setPrivacySaving] = useState(false);

    // Projects and achievements
    const [projectForm, setProjectForm] = useState({
        title: "",
        description: "",
        projectLink: ""
    });
    const [editingProjectIndex, setEditingProjectIndex] = useState(null);
    const [projectSaving, setProjectSaving] = useState(false);
    const [achievementInput, setAchievementInput] = useState("");
    const [achievementSaving, setAchievementSaving] = useState(false);

    // Fetch protected profile photo
    const fetchProfilePhoto = async (filename) => {
        if (!filename) {
            setPhotoUrl("");
            return;
        }

        try {
            const response = await api.get(
                `/student/profile/photo/${encodeURIComponent(filename)}`,
                { responseType: "blob" }
            );

            const imageUrl = URL.createObjectURL(response.data);
            setPhotoUrl(imageUrl);

        } catch (error) {
            console.error("Photo fetch failed:", error);
            setPhotoUrl("");
        }
    };

    // Fetch student profile
    const fetchProfile = async () => {
        try {
            const response = await api.get("/student/profile/me");
            const data = response.data.profile;

            setProfile(data);
            setPrivacySettings({
    profileVisibility: data.privacy?.profileVisibility || "public",
    showAcademicDetails: data.privacy?.showAcademicDetails ?? true,
    allowDiscovery: data.privacy?.allowDiscovery ?? true
});

            setFormData({
                fullName: data.fullName || "",
                bio: data.bio || "",
                department: data.department || "",
                branch: data.branch || "",
                academicYear: data.academicYear || "",
                semester: data.semester || "",
                skills: data.skills?.join(", ") || "",
                interests: data.interests?.join(", ") || ""
            });

            await fetchProfilePhoto(data.profilePhoto);

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load your profile."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProfile();
    }, []);

    // Release temporary image URLs
    useEffect(() => {
        return () => {
            if (photoUrl) {
                URL.revokeObjectURL(photoUrl);
            }
        };
    }, [photoUrl]);

    // Handle form input
    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    // Update student profile
    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");
        setSaving(true);

        try {
            const payload = {
                fullName: formData.fullName.trim(),
                bio: formData.bio.trim(),
                department: formData.department.trim(),
                branch: formData.branch.trim(),
                academicYear: Number(formData.academicYear),
                semester: Number(formData.semester),

                skills: formData.skills
                    .split(",")
                    .map(item => item.trim())
                    .filter(Boolean),

                interests: formData.interests
                    .split(",")
                    .map(item => item.trim())
                    .filter(Boolean)
            };

            const response = await api.put(
                "/student/profile/me",
                payload
            );

            setProfile(response.data.profile);
            setIsEditing(false);
            setSuccess("Profile updated successfully!");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update profile."
            );
        } finally {
            setSaving(false);
        }
    };

    // Upload profile photo
    const handlePhotoUpload = async () => {
        if (!photoFile) {
            setError("Please select a photo first.");
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(photoFile.type)) {
            setError("Only JPG, PNG and WEBP images are allowed.");
            return;
        }

        if (photoFile.size > 2 * 1024 * 1024) {
            setError("Photo size must be less than 2 MB.");
            return;
        }

        const uploadData = new FormData();
        uploadData.append("profilePhoto", photoFile);

        setPhotoUploading(true);
        setError("");
        setSuccess("");

        try {
            const response = await api.post(
                "/student/profile/photo",
                uploadData,
                {
                    headers: {
                        "Content-Type": undefined
                    }
                }
            );

            const filename = response.data.profilePhoto;

            setProfile(previous => ({
                ...previous,
                profilePhoto: filename
            }));

            await fetchProfilePhoto(filename);

            setPhotoFile(null);

            setSuccess("Profile photo updated successfully!");

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to upload profile photo."
            );
        } finally {
            setPhotoUploading(false);
        }
    };

    // Save privacy settings
const handlePrivacySave = async () => {
    setError("");
    setSuccess("");
    setPrivacySaving(true);

    try {
        await api.patch(
            "/student/profile/privacy",
            privacySettings
        );

        setProfile(previous => ({
            ...previous,
            privacy: { ...privacySettings }
        }));

        setSuccess("Privacy settings updated successfully!");

    } catch (err) {
        setError(
            err.response?.data?.message ||
            "Unable to update privacy settings."
        );
    } finally {
        setPrivacySaving(false);
    }
};

    // Add or update a project
    const handleProjectSubmit = async (e) => {
        e.preventDefault();

        const title = projectForm.title.trim();
        if (!title) {
            setError("Project title is required.");
            return;
        }

        const nextProjects = [...(profile.projects || [])];
        const project = {
            title,
            description: projectForm.description.trim(),
            projectLink: projectForm.projectLink.trim()
        };

        if (editingProjectIndex === null) {
            nextProjects.push(project);
        } else {
            nextProjects[editingProjectIndex] = project;
        }

        setProjectSaving(true);
        setError("");
        setSuccess("");

        try {
            const response = await api.put("/student/profile/me", {
                projects: nextProjects
            });
            setProfile(response.data.profile);
            setProjectForm({ title: "", description: "", projectLink: "" });
            setEditingProjectIndex(null);
            setSuccess(editingProjectIndex === null ? "Project added successfully!" : "Project updated successfully!");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to save project.");
        } finally {
            setProjectSaving(false);
        }
    };

    // Load a project into the form for editing
    const handleProjectEdit = (project, index) => {
        setProjectForm({
            title: project.title || "",
            description: project.description || "",
            projectLink: project.projectLink || ""
        });
        setEditingProjectIndex(index);
        setError("");
        setSuccess("");
    };

    // Delete a project
    const handleProjectDelete = async (index) => {
        const nextProjects = (profile.projects || []).filter((_, i) => i !== index);
        setProjectSaving(true);
        setError("");
        setSuccess("");

        try {
            const response = await api.put("/student/profile/me", {
                projects: nextProjects
            });
            setProfile(response.data.profile);
            if (editingProjectIndex === index) {
                setProjectForm({ title: "", description: "", projectLink: "" });
                setEditingProjectIndex(null);
            }
            setSuccess("Project deleted successfully!");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to delete project.");
        } finally {
            setProjectSaving(false);
        }
    };

    // Add an achievement
    const handleAchievementAdd = async () => {
        const value = achievementInput.trim();
        if (!value) {
            setError("Please enter an achievement.");
            return;
        }

        const nextAchievements = [...(profile.achievements || []), value];
        setAchievementSaving(true);
        setError("");
        setSuccess("");

        try {
            const response = await api.put("/student/profile/me", {
                achievements: nextAchievements
            });
            setProfile(response.data.profile);
            setAchievementInput("");
            setSuccess("Achievement added successfully!");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to add achievement.");
        } finally {
            setAchievementSaving(false);
        }
    };

    // Remove an achievement
    const handleAchievementDelete = async (index) => {
        const nextAchievements = (profile.achievements || []).filter((_, i) => i !== index);
        setAchievementSaving(true);
        setError("");
        setSuccess("");

        try {
            const response = await api.put("/student/profile/me", {
                achievements: nextAchievements
            });
            setProfile(response.data.profile);
            setSuccess("Achievement removed successfully!");
        } catch (err) {
            setError(err.response?.data?.message || "Unable to remove achievement.");
        } finally {
            setAchievementSaving(false);
        }
    };

    // Reset edit form
    const handleCancel = () => {
        setIsEditing(false);
        setError("");

        setFormData({
            fullName: profile.fullName || "",
            bio: profile.bio || "",
            department: profile.department || "",
            branch: profile.branch || "",
            academicYear: profile.academicYear || "",
            semester: profile.semester || "",
            skills: profile.skills?.join(", ") || "",
            interests: profile.interests?.join(", ") || ""
        });
    };

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <p className="text-slate-500">Loading profile...</p>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="p-8 text-center">
                <p className="text-red-600">
                    {error || "Profile not found."}
                </p>

                <Link
                    to="/dashboard"
                    className="mt-4 inline-block text-blue-600"
                >
                    Back to Dashboard
                </Link>
            </div>
        );
    }

    const inputClass =
        "w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

    return (
        <div className="min-h-screen bg-slate-50">

            {/* Navbar */}
            <nav className="border-b bg-white px-6 py-4">
                <div className="mx-auto flex max-w-5xl items-center justify-between">

                    <h1 className="text-2xl font-bold text-blue-600">
                        VibeMeta
                    </h1>

                    <Link
                        to="/dashboard"
                        className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-100"
                    >
                        Dashboard
                    </Link>

                </div>
            </nav>

            <main className="mx-auto max-w-5xl px-6 py-10">

                {/* Page Header */}
                <div className="mb-8 flex flex-wrap items-center justify-between gap-4">

                    <h2 className="text-3xl font-bold text-slate-800">
                        My Profile
                    </h2>

                    {!isEditing && (
                        <button
                            onClick={() => {
                                setError("");
                                setSuccess("");
                                setIsEditing(true);
                            }}
                            className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700"
                        >
                            Edit Profile
                        </button>
                    )}

                </div>

                {/* Messages */}
                {error && (
                    <p className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                        {error}
                    </p>
                )}

                {success && (
                    <p className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                        {success}
                    </p>
                )}

                {/* Edit Profile */}
                {isEditing ? (

                    <form
                        onSubmit={handleSubmit}
                        className="space-y-6 rounded-2xl border border-slate-100 bg-white p-8 shadow-sm"
                    >

                        <h3 className="text-xl font-semibold text-slate-800">
                            Edit Your Details
                        </h3>

                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Full Name
                            </label>

                            <input
                                name="fullName"
                                value={formData.fullName}
                                onChange={handleChange}
                                className={inputClass}
                                maxLength={60}
                                required
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                About Me
                            </label>

                            <textarea
                                name="bio"
                                value={formData.bio}
                                onChange={handleChange}
                                className={inputClass}
                                rows={4}
                                maxLength={250}
                                placeholder="Write something about yourself..."
                            />
                        </div>

                        <div className="grid gap-5 sm:grid-cols-2">

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Department
                                </label>

                                <input
                                    name="department"
                                    value={formData.department}
                                    onChange={handleChange}
                                    className={inputClass}
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Branch
                                </label>

                                <input
                                    name="branch"
                                    value={formData.branch}
                                    onChange={handleChange}
                                    className={inputClass}
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Academic Year
                                </label>

                                <input
                                    type="number"
                                    name="academicYear"
                                    value={formData.academicYear}
                                    onChange={handleChange}
                                    className={inputClass}
                                    min="1"
                                    max="6"
                                    required
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Semester
                                </label>

                                <input
                                    type="number"
                                    name="semester"
                                    value={formData.semester}
                                    onChange={handleChange}
                                    className={inputClass}
                                    min="1"
                                    max="12"
                                    required
                                />
                            </div>

                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Skills
                            </label>

                            <input
                                name="skills"
                                value={formData.skills}
                                onChange={handleChange}
                                className={inputClass}
                                placeholder="Python, React, Java"
                            />

                            <p className="mt-1 text-xs text-slate-500">
                                Separate skills using commas.
                            </p>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm font-medium">
                                Interests
                            </label>

                            <input
                                name="interests"
                                value={formData.interests}
                                onChange={handleChange}
                                className={inputClass}
                                placeholder="Coding, AI, Sports"
                            />

                            <p className="mt-1 text-xs text-slate-500">
                                Separate interests using commas.
                            </p>
                        </div>

                        <div className="flex flex-wrap gap-3">

                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                            >
                                {saving ? "Saving..." : "Save Changes"}
                            </button>

                            <button
                                type="button"
                                onClick={handleCancel}
                                className="rounded-lg border border-slate-300 px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                            >
                                Cancel
                            </button>

                        </div>

                    </form>

                ) : (

                    /* Profile View */
                    <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-sm">

                        {/* Profile Photo */}
                        <div className="mb-8 flex flex-col items-center gap-4 sm:flex-row">

                            <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-3xl font-bold text-blue-600">

                                {photoUrl ? (
                                    <img
                                        src={photoUrl}
                                        alt="Profile"
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    profile.fullName?.charAt(0)?.toUpperCase() || "S"
                                )}

                            </div>

                            <div className="flex flex-col items-center gap-2 sm:items-start">

                                <h3 className="text-2xl font-semibold text-slate-800">
                                    {profile.fullName}
                                </h3>

                                <p className="text-sm text-slate-500">
                                    {profile.department} · {profile.branch}
                                </p>

                                <label className="cursor-pointer rounded-lg border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50">
                                    Choose Photo

                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="hidden"
                                        onChange={(e) => {
                                            setPhotoFile(
                                                e.target.files?.[0] || null
                                            );
                                            setError("");
                                            setSuccess("");
                                        }}
                                    />
                                </label>

                                {photoFile && (
                                    <div className="flex flex-col items-center gap-2 sm:items-start">

                                        <p className="max-w-48 truncate text-xs text-slate-500">
                                            {photoFile.name}
                                        </p>

                                        <button
                                            type="button"
                                            onClick={handlePhotoUpload}
                                            disabled={photoUploading}
                                            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {photoUploading
                                                ? "Uploading..."
                                                : "Upload Photo"}
                                        </button>

                                    </div>
                                )}

                            </div>

                        </div>

                        {/* Profile Details */}
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">

                            <div>
                                <p className="text-sm text-slate-500">
                                    Academic Year
                                </p>

                                <p className="mt-1 font-semibold text-slate-800">
                                    {profile.academicYear ?? "Not provided"}
                                </p>
                            </div>

                            <div>
                                <p className="text-sm text-slate-500">
                                    Semester
                                </p>

                                <p className="mt-1 font-semibold text-slate-800">
                                    {profile.semester ?? "Not provided"}
                                </p>
                            </div>

                            <div className="sm:col-span-2">
                                <p className="text-sm text-slate-500">
                                    About Me
                                </p>

                                <p className="mt-1 text-slate-800">
                                    {profile.bio || "No bio added yet."}
                                </p>
                            </div>

                            <div className="sm:col-span-2">
                                <p className="text-sm text-slate-500">
                                    Skills
                                </p>

                                <div className="mt-2 flex flex-wrap gap-2">

                                    {profile.skills?.length > 0 ? (
                                        profile.skills.map((skill, index) => (
                                            <span
                                                key={index}
                                                className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-700"
                                            >
                                                {skill}
                                            </span>
                                        ))
                                    ) : (
                                        <p className="text-sm text-slate-500">
                                            No skills added yet.
                                        </p>
                                    )}

                                </div>
                            </div>

                            <div className="sm:col-span-2">
                                <p className="text-sm text-slate-500">
                                    Interests
                                </p>

                                <div className="mt-2 flex flex-wrap gap-2">

                                    {profile.interests?.length > 0 ? (
                                        profile.interests.map((interest, index) => (
                                            <span
                                                key={index}
                                                className="rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700"
                                            >
                                                {interest}
                                            </span>
                                        ))
                                    ) : (
                                        <p className="text-sm text-slate-500">
                                            No interests added yet.
                                        </p>
                                    )}

                                </div>
                            </div>

                        </div>


{/* Privacy Settings */}
<div className="mt-10 border-t border-slate-200 pt-8">

    <h3 className="text-xl font-semibold text-slate-800">
        Privacy Settings
    </h3>

    <p className="mt-1 text-sm text-slate-500">
        Control how other students can view and discover your profile.
    </p>

    <div className="mt-6 space-y-6">

        {/* Profile Visibility */}
        <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
                Profile Visibility
            </label>

            <select
                value={privacySettings.profileVisibility}
                onChange={(e) =>
                    setPrivacySettings(previous => ({
                        ...previous,
                        profileVisibility: e.target.value
                    }))
                }
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 sm:max-w-sm"
            >
                <option value="public">Public</option>
                <option value="private">Private</option>
            </select>

            <p className="mt-1 text-xs text-slate-500">
                Public profiles can be viewed by other students.
            </p>
        </div>

        {/* Academic Details */}
        <label className="flex cursor-pointer items-start gap-3">
            <input
                type="checkbox"
                checked={privacySettings.showAcademicDetails}
                onChange={(e) =>
                    setPrivacySettings(previous => ({
                        ...previous,
                        showAcademicDetails: e.target.checked
                    }))
                }
                className="mt-1 h-4 w-4 accent-blue-600"
            />

            <span>
                <span className="block font-medium text-slate-700">
                    Show Academic Details
                </span>
                <span className="text-sm text-slate-500">
                    Allow others to see your academic information.
                </span>
            </span>
        </label>

        {/* Allow Discovery */}
        <label className="flex cursor-pointer items-start gap-3">
            <input
                type="checkbox"
                checked={privacySettings.allowDiscovery}
                onChange={(e) =>
                    setPrivacySettings(previous => ({
                        ...previous,
                        allowDiscovery: e.target.checked
                    }))
                }
                className="mt-1 h-4 w-4 accent-blue-600"
            />

            <span>
                <span className="block font-medium text-slate-700">
                    Allow Profile Discovery
                </span>
                <span className="text-sm text-slate-500">
                    Allow other students to discover your profile.
                </span>
            </span>
        </label>

        <button
            type="button"
            onClick={handlePrivacySave}
            disabled={privacySaving}
            className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
            {privacySaving ? "Saving..." : "Save Privacy Settings"}
        </button>

    </div>
</div>

                        {/* Projects */}
                        <div className="mt-10 border-t border-slate-200 pt-8">
                            <h3 className="text-xl font-semibold text-slate-800">My Projects</h3>
                            <p className="mt-1 text-sm text-slate-500">Showcase the projects you have built.</p>

                            <form onSubmit={handleProjectSubmit} className="mt-5 space-y-4 rounded-xl bg-slate-50 p-5">
                                <h4 className="font-semibold text-slate-700">
                                    {editingProjectIndex === null ? "Add a Project" : "Edit Project"}
                                </h4>
                                <input
                                    value={projectForm.title}
                                    onChange={(e) => setProjectForm(previous => ({ ...previous, title: e.target.value }))}
                                    className={inputClass}
                                    placeholder="Project title"
                                    maxLength={100}
                                    required
                                />
                                <textarea
                                    value={projectForm.description}
                                    onChange={(e) => setProjectForm(previous => ({ ...previous, description: e.target.value }))}
                                    className={inputClass}
                                    placeholder="Project description"
                                    rows={3}
                                    maxLength={500}
                                />
                                <input
                                    type="url"
                                    value={projectForm.projectLink}
                                    onChange={(e) => setProjectForm(previous => ({ ...previous, projectLink: e.target.value }))}
                                    className={inputClass}
                                    placeholder="GitHub or demo URL (https://...)"
                                />
                                <div className="flex flex-wrap gap-3">
                                    <button type="submit" disabled={projectSaving} className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
                                        {projectSaving ? "Saving..." : editingProjectIndex === null ? "Add Project" : "Update Project"}
                                    </button>
                                    {editingProjectIndex !== null && (
                                        <button type="button" onClick={() => { setProjectForm({ title: "", description: "", projectLink: "" }); setEditingProjectIndex(null); }} className="rounded-lg border border-slate-300 px-5 py-2.5 font-semibold text-slate-700">
                                            Cancel Edit
                                        </button>
                                    )}
                                </div>
                            </form>

                            <div className="mt-5 space-y-3">
                                {profile.projects?.length ? profile.projects.map((project, index) => (
                                    <div key={`${project.title}-${index}`} className="rounded-xl border border-slate-200 p-5">
                                        <h4 className="font-semibold text-slate-800">{project.title}</h4>
                                        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{project.description || "No description added."}</p>
                                        {project.projectLink && (
                                            <a href={project.projectLink} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all text-sm font-medium text-blue-600 hover:underline">
                                                View Project
                                            </a>
                                        )}
                                        <div className="mt-4 flex gap-3">
                                            <button type="button" onClick={() => handleProjectEdit(project, index)} className="text-sm font-semibold text-blue-600 hover:underline">Edit</button>
                                            <button type="button" onClick={() => handleProjectDelete(index)} disabled={projectSaving} className="text-sm font-semibold text-red-600 hover:underline disabled:opacity-50">Delete</button>
                                        </div>
                                    </div>
                                )) : (
                                    <p className="text-sm text-slate-500">No projects added yet.</p>
                                )}
                            </div>
                        </div>

                        {/* Achievements */}
                        <div className="mt-10 border-t border-slate-200 pt-8">
                            <h3 className="text-xl font-semibold text-slate-800">Achievements</h3>
                            <p className="mt-1 text-sm text-slate-500">Add certificates, awards, hackathons or other achievements.</p>

                            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                                <input
                                    value={achievementInput}
                                    onChange={(e) => setAchievementInput(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleAchievementAdd(); } }}
                                    className={inputClass}
                                    placeholder="Enter an achievement"
                                    maxLength={200}
                                />
                                <button type="button" onClick={handleAchievementAdd} disabled={achievementSaving || !achievementInput.trim()} className="shrink-0 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                                    {achievementSaving ? "Saving..." : "Add Achievement"}
                                </button>
                            </div>

                            <div className="mt-5 space-y-3">
                                {profile.achievements?.length ? profile.achievements.map((achievement, index) => (
                                    <div key={`${achievement}-${index}`} className="flex items-start justify-between gap-4 rounded-lg border border-slate-200 px-4 py-3">
                                        <p className="text-sm text-slate-700">{achievement}</p>
                                        <button type="button" onClick={() => handleAchievementDelete(index)} disabled={achievementSaving} className="shrink-0 text-sm font-semibold text-red-600 hover:underline disabled:opacity-50">
                                            Remove
                                        </button>
                                    </div>
                                )) : (
                                    <p className="text-sm text-slate-500">No achievements added yet.</p>
                                )}
                            </div>
                        </div>

                    </div>

                )}

            </main>
        </div>
    );
}

export default Profile;
