
import express from "express";

import protect, {
    authorizeRoles
} from "../middleware/authMiddleware.js";

import {
    getPendingVerifications,
    viewVerificationDocument,
    approveStudent,
    rejectStudent,
    getStudentManagement,
    getStudentProfileDetails
} from "../controllers/adminController.js";

const router = express.Router();

// All routes require admin authentication
router.use(protect);
router.use(authorizeRoles("admin"));

// Student Management
router.get("/students", getStudentManagement);

// Complete Student Profile
router.get("/students/:userId", getStudentProfileDetails);

// Get pending student verifications
router.get("/verifications/pending", getPendingVerifications);

// View private college ID document
router.get(
    "/verifications/:verificationId/document",
    viewVerificationDocument
);

// Approve student
router.patch(
    "/verifications/:verificationId/approve",
    approveStudent
);

// Reject student
router.patch(
    "/verifications/:verificationId/reject",
    rejectStudent
);

export default router;
