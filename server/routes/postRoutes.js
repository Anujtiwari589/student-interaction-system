
import express from "express";

import protect from "../middleware/authMiddleware.js";

import {
    createPost,
    getFeed
} from "../controllers/postController.js";

const router = express.Router();

// All routes require authentication
router.use(protect);

// Create a new post
router.post("/", createPost);

// Get latest posts
router.get("/feed", getFeed);

export default router;
