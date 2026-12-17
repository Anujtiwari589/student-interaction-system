import express from "express";
import {
    registerStudent,
    loginStudent
} from "../controllers/authController.js";

import protect, {
    authorizeRoles
} from "../middleware/authMiddleware.js";

import {
    uploadVerificationDocument
} from "../middleware/verificationUploadMiddleware.js";

const router = express.Router();

// Public routes
router.post(
    "/register",
    uploadVerificationDocument,
    registerStudent
);

router.post("/login", loginStudent);

// Protected routes
router.get("/me", protect, (req, res) => {
    res.status(200).json({
        success: true,
        message: "Authenticated user details",
        user: req.user
    });
});

// Admin-only test route
router.get(
    "/admin-test",
    protect,
    authorizeRoles("admin"),
    (req, res) => {
        res.status(200).json({
            success: true,
            message: "Welcome to VibeMeta Admin Panel",
            user: req.user
        });
    }
);

export default router;
