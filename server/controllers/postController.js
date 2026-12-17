import createNotification from "../services/notificationService.js";
import mongoose from "mongoose";

import Post from "../models/Post.js";
import Student from "../models/Student.js";
import User from "../models/User.js";


// HELPER: FORMAT COMMENTS WITHOUT EXPOSING PRIVATE USER DATA
const formatComments = async (comments) => {
    const userIds = [
        ...new Set(comments.map((comment) => comment.user.toString()))
    ];

    const students = await Student.find({
        userId: { $in: userIds }
    }).select("userId fullName profilePhoto");

    const studentMap = new Map();

    students.forEach((student) => {
        studentMap.set(student.userId.toString(), student);
    });

    return comments.map((comment) => {
        const commentData = comment.toObject();

        const student = studentMap.get(
            comment.user.toString()
        );

        return {
            ...commentData,
            user: student
                ? {
                    id: student.userId,
                    fullName: student.fullName,
                    profilePhoto: student.profilePhoto
                }
                : {
                    id: comment.user,
                    fullName: "Student",
                    profilePhoto: ""
                }
        };
    });
};


// CREATE NEW POST
export const createPost = async (req, res) => {
    try {
        const { content } = req.body;

        if (typeof content !== "string" || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: "Post content is required."
            });
        }

        if (content.trim().length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Post cannot exceed 2000 characters."
            });
        }

        const student = await Student.findOne({
            userId: req.user.id
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found."
            });
        }

        const post = await Post.create({
            author: student._id,
            content: content.trim()
        });

        const populatedPost = await Post.findById(post._id)
            .populate("author", "fullName profilePhoto");

        return res.status(201).json({
            success: true,
            message: "Post created successfully.",
            post: populatedPost
        });

    } catch (error) {
        console.error("Create Post Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create post."
        });
    }
};


// GET STUDENT FEED
export const getFeed = async (req, res) => {
    try {
        const page = Math.max(
            1,
            parseInt(req.query.page) || 1
        );

        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit) || 10)
        );

        const activeUserIds = await User.find({
            role: "student",
            accountStatus: "active"
        }).distinct("_id");

        const studentIds = await Student.find({
            userId: { $in: activeUserIds },
            "privacy.profileVisibility": "public"
        }).distinct("_id");

        const filter = {
            author: { $in: studentIds },
            status: "published"
        };

        const [posts, totalPosts] = await Promise.all([
            Post.find(filter)
                .populate("author", "fullName profilePhoto")
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit),

            Post.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            message: "Feed fetched successfully.",
            pagination: {
                currentPage: page,
                limit,
                totalPosts,
                totalPages: Math.ceil(totalPosts / limit)
            },
            posts
        });

    } catch (error) {
        console.error("Get Feed Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch feed."
        });
    }
};


// LIKE / UNLIKE POST
export const togglePostLike = async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid post ID."
            });
        }

        const post = await Post.findOne({
            _id: postId,
            status: "published"
        });

        if (!post) {
            return res.status(404).json({
                success: false,
                message: "Post not found."
            });
        }

        const alreadyLiked = post.likes.some(
            (id) => id.toString() === userId.toString()
        );

        if (alreadyLiked) {
            post.likes.pull(userId);
        } else {
            post.likes.addToSet(userId);
        }

        await post.save();

        // Notify post owner only when someone likes the post
if (!alreadyLiked) {
    const postOwner = await Student.findById(post.author)
        .select("userId");

    if (postOwner) {
        await createNotification({
            recipient: postOwner.userId,
            sender: userId,
            type: "post_like",
            message: "Someone liked your post.",
            relatedId: post._id
        });
    }
}

        return res.status(200).json({
            success: true,
            message: alreadyLiked
                ? "Post unliked successfully."
                : "Post liked successfully.",
            liked: !alreadyLiked,
            totalLikes: post.likes.length
        });

    } catch (error) {
        console.error("Toggle Like Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update like."
        });
    }
};


// ADD COMMENT
export const addComment = async (req, res) => {
    try {
        const { postId } = req.params;
        const { content } = req.body;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid post ID."
            });
        }

        if (typeof content !== "string" || !content.trim()) {
            return res.status(400).json({
                success: false,
                message: "Comment cannot be empty."
            });
        }

        if (content.trim().length > 500) {
            return res.status(400).json({
                success: false,
                message: "Comment cannot exceed 500 characters."
            });
        }

        const post = await Post.findOne({
            _id: postId,
            status: "published"
        });

        if (!post) {
            return res.status(404).json({
                success: false,
                message: "Post not found."
            });
        }

        post.comments.push({
            user: req.user.id,
            content: content.trim()
        });

        await post.save();

        // Notify post owner when someone comments
const postOwner = await Student.findById(post.author)
    .select("userId");

if (postOwner) {
    await createNotification({
        recipient: postOwner.userId,
        sender: req.user.id,
        type: "post_comment",
        message: "Someone commented on your post.",
        relatedId: post._id
    });
}

        const formattedComments = await formatComments(
            post.comments
        );

        const addedComment =
            formattedComments[formattedComments.length - 1];

        return res.status(201).json({
            success: true,
            message: "Comment added successfully.",
            comment: addedComment,
            totalComments: post.comments.length
        });

    } catch (error) {
        console.error("Add Comment Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to add comment."
        });
    }
};


// GET POST COMMENTS
export const getPostComments = async (req, res) => {
    try {
        const { postId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(postId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid post ID."
            });
        }

        const post = await Post.findOne({
            _id: postId,
            status: "published"
        });

        if (!post) {
            return res.status(404).json({
                success: false,
                message: "Post not found."
            });
        }

        const comments = await formatComments(post.comments);

        return res.status(200).json({
            success: true,
            totalComments: comments.length,
            comments
        });

    } catch (error) {
        console.error("Get Comments Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch comments."
        });
    }
};
