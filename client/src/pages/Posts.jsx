
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import api from "../services/api";

function Posts() {
    const user = useSelector((state) => state.auth.user);

    const userId = user?.id || user?._id;

    const [content, setContent] = useState("");
    const [posts, setPosts] = useState([]);

    const [commentsByPost, setCommentsByPost] = useState({});
    const [commentInputs, setCommentInputs] = useState({});
    const [openComments, setOpenComments] = useState({});

    const [loading, setLoading] = useState(true);
    const [publishing, setPublishing] = useState(false);
    const [likingPost, setLikingPost] = useState(null);
    const [commentingPost, setCommentingPost] = useState(null);

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // FETCH FEED
    const fetchFeed = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("/posts/feed");

            setPosts(response.data.posts || []);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load posts."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFeed();
    }, []);

    // CREATE POST
    const handleCreatePost = async (e) => {
        e.preventDefault();

        if (!content.trim()) {
            setError("Please write something before publishing.");
            return;
        }

        try {
            setPublishing(true);
            setError("");
            setMessage("");

            await api.post("/posts", {
                content: content.trim()
            });

            setContent("");
            setMessage("Your post has been published!");

            await fetchFeed();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to publish your post."
            );
        } finally {
            setPublishing(false);
        }
    };

    // LIKE / UNLIKE POST
    const handleLike = async (postId) => {
        try {
            setLikingPost(postId);
            setError("");

            const response = await api.patch(
                `/posts/${postId}/like`
            );

            const { liked } = response.data;

            setPosts((previousPosts) =>
                previousPosts.map((post) => {
                    if (post._id !== postId) return post;

                    const currentLikes = (post.likes || []).filter(
                        (id) => id.toString() !== userId?.toString()
                    );

                    return {
                        ...post,
                        likes: liked && userId
                            ? [...currentLikes, userId]
                            : currentLikes
                    };
                })
            );
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update like."
            );
        } finally {
            setLikingPost(null);
        }
    };

    // FETCH COMMENTS
    const fetchComments = async (postId) => {
        try {
            const response = await api.get(
                `/posts/${postId}/comments`
            );

            setCommentsByPost((previous) => ({
                ...previous,
                [postId]: response.data.comments || []
            }));
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load comments."
            );
        }
    };

    // OPEN / CLOSE COMMENTS
    const handleToggleComments = async (postId) => {
        const isOpen = Boolean(openComments[postId]);

        setOpenComments((previous) => ({
            ...previous,
            [postId]: !isOpen
        }));

        if (!isOpen) {
            await fetchComments(postId);
        }
    };

    // ADD COMMENT
    const handleAddComment = async (postId) => {
        const comment = commentInputs[postId] || "";

        if (!comment.trim()) {
            return;
        }

        try {
            setCommentingPost(postId);
            setError("");

            await api.post(
                `/posts/${postId}/comments`,
                {
                    content: comment.trim()
                }
            );

            setCommentInputs((previous) => ({
                ...previous,
                [postId]: ""
            }));

            await fetchComments(postId);
            await fetchFeed();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to add comment."
            );
        } finally {
            setCommentingPost(null);
        }
    };

    // FORMAT DATE
    const formatDate = (date) => {
        return new Date(date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    };

    return (
        <div className="min-h-screen bg-slate-50">

            <div className="mx-auto max-w-3xl px-4 py-8">

                {/* HEADER */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-slate-800">
                        VibeMeta Feed
                    </h1>

                    <p className="mt-2 text-slate-500">
                        Share your thoughts and connect with your college community.
                    </p>
                </div>

                {/* CREATE POST */}
                <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">

                    <h2 className="mb-4 text-lg font-semibold text-slate-800">
                        Create a Post
                    </h2>

                    <form onSubmit={handleCreatePost}>

                        <textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="What's happening in your college?"
                            maxLength={2000}
                            rows={4}
                            className="w-full resize-none rounded-xl border border-slate-200 p-4 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />

                        <div className="mt-3 flex items-center justify-between">

                            <span className="text-sm text-slate-400">
                                {content.length}/2000
                            </span>

                            <button
                                type="submit"
                                disabled={publishing || !content.trim()}
                                className="rounded-xl bg-blue-600 px-6 py-2.5 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {publishing ? "Publishing..." : "Publish Post"}
                            </button>

                        </div>
                    </form>
                </div>

                {/* ALERTS */}
                {error && (
                    <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {message && (
                    <div className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                        {message}
                    </div>
                )}

                {/* FEED HEADER */}
                <div className="mb-4 flex items-center justify-between">

                    <h2 className="text-xl font-bold text-slate-800">
                        Recent Posts
                    </h2>

                    <button
                        onClick={fetchFeed}
                        className="text-sm font-medium text-blue-600 hover:underline"
                    >
                        Refresh
                    </button>

                </div>

                {/* LOADING */}
                {loading ? (
                    <div className="py-10 text-center text-slate-500">
                        Loading posts...
                    </div>
                ) : posts.length === 0 ? (

                    <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">

                        <h3 className="font-semibold text-slate-700">
                            No posts yet
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Be the first student to share something!
                        </p>

                    </div>

                ) : (

                    <div className="space-y-5">

                        {posts.map((post) => {
                            const likes = post.likes || [];
                            const comments = commentsByPost[post._id] || [];

                            const isLiked = likes.some(
                                (id) => id.toString() === userId?.toString()
                            );

                            return (
                                <article
                                    key={post._id}
                                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                                >

                                    {/* AUTHOR */}
                                    <div className="mb-4 flex items-center gap-3">

                                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
                                            {post.author?.fullName
                                                ?.charAt(0)
                                                ?.toUpperCase() || "S"}
                                        </div>

                                        <div>
                                            <h3 className="font-semibold text-slate-800">
                                                {post.author?.fullName || "Student"}
                                            </h3>

                                            <p className="text-xs text-slate-400">
                                                {post.createdAt
                                                    ? formatDate(post.createdAt)
                                                    : ""}
                                            </p>
                                        </div>

                                    </div>

                                    {/* POST CONTENT */}
                                    <p className="break-words whitespace-pre-wrap leading-relaxed text-slate-700">
                                        {post.content}
                                    </p>

                                    {/* COUNTS */}
                                    <div className="mt-5 flex justify-between border-b border-slate-100 pb-3 text-sm text-slate-500">

                                        <span>
                                            {likes.length} {likes.length === 1 ? "Like" : "Likes"}
                                        </span>

                                        <span>
                                            {post.comments?.length || 0} Comments
                                        </span>

                                    </div>

                                    {/* ACTION BUTTONS */}
                                    <div className="mt-3 flex gap-4">

                                        <button
                                            onClick={() => handleLike(post._id)}
                                            disabled={likingPost === post._id || !userId}
                                            className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
                                                isLiked
                                                    ? "bg-blue-50 text-blue-700"
                                                    : "text-slate-600 hover:bg-slate-50"
                                            } disabled:opacity-50`}
                                        >
                                            {likingPost === post._id
                                                ? "Updating..."
                                                : isLiked
                                                    ? "♥ Liked"
                                                    : "♡ Like"}
                                        </button>

                                        <button
                                            onClick={() => handleToggleComments(post._id)}
                                            className="flex-1 rounded-lg py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                                        >
                                            💬 {openComments[post._id]
                                                ? "Hide Comments"
                                                : "Comments"}
                                        </button>

                                    </div>

                                    {/* COMMENTS SECTION */}
                                    {openComments[post._id] && (

                                        <div className="mt-4 border-t border-slate-100 pt-4">

                                            <h4 className="mb-3 font-semibold text-slate-800">
                                                Comments
                                            </h4>

                                            {/* COMMENT LIST */}
                                            <div className="space-y-3">

                                                {comments.length === 0 ? (
                                                    <p className="text-sm text-slate-400">
                                                        No comments yet. Start the conversation!
                                                    </p>
                                                ) : (

                                                    comments.map((comment) => (
                                                        <div
                                                            key={comment._id}
                                                            className="rounded-xl bg-slate-50 p-3"
                                                        >

                                                            <div className="flex items-center justify-between gap-2">

                                                                <span className="text-sm font-semibold text-slate-800">
                                                                    {comment.user?.fullName || "Student"}
                                                                </span>

                                                                <span className="text-xs text-slate-400">
                                                                    {comment.createdAt
                                                                        ? formatDate(comment.createdAt)
                                                                        : ""}
                                                                </span>

                                                            </div>

                                                            <p className="mt-1 break-words text-sm text-slate-600">
                                                                {comment.content}
                                                            </p>

                                                        </div>
                                                    ))

                                                )}

                                            </div>

                                            {/* ADD COMMENT */}
                                            <div className="mt-4 flex gap-2">

                                                <input
                                                    type="text"
                                                    maxLength={500}
                                                    value={commentInputs[post._id] || ""}
                                                    onChange={(e) =>
                                                        setCommentInputs((previous) => ({
                                                            ...previous,
                                                            [post._id]: e.target.value
                                                        }))
                                                    }
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter" && !e.shiftKey) {
                                                            e.preventDefault();
                                                            handleAddComment(post._id);
                                                        }
                                                    }}
                                                    placeholder="Write a comment..."
                                                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm outline-none focus:border-blue-500"
                                                />

                                                <button
                                                    onClick={() => handleAddComment(post._id)}
                                                    disabled={
                                                        commentingPost === post._id ||
                                                        !(commentInputs[post._id] || "").trim()
                                                    }
                                                    className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                                >
                                                    {commentingPost === post._id
                                                        ? "Sending..."
                                                        : "Send"}
                                                </button>

                                            </div>

                                        </div>
                                    )}

                                </article>
                            );
                        })}

                    </div>
                )}

            </div>
        </div>
    );
}

export default Posts;
