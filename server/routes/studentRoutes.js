import express from "express";
import protect from "../middleware/authMiddleware.js";
import {
    protectVerificationResubmission
} from "../middleware/authMiddleware.js";
import {
    getMyProfile,
    updateMyProfile,
    updatePrivacySettings,
    uploadStudentPhoto,
    getStudentPhoto,
    discoverStudents,
    getPublicStudentProfile,
    resubmitVerification
} from "../controllers/studentController.js";
import { uploadVerificationDocument } from "../middleware/verificationUploadMiddleware.js";

import { uploadProfilePhoto } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// My Profile
router.get("/profile/me", protect, getMyProfile);
router.put("/profile/me", protect, updateMyProfile);

// Privacy Settings
router.patch("/profile/privacy", protect, updatePrivacySettings);

// Profile Photo
router.post(
    "/profile/photo",
    protect,
    uploadProfilePhoto,
    uploadStudentPhoto
);

// Student Verification Resubmission
router.post(
    "/verification/resubmit",
    protectVerificationResubmission,
    uploadVerificationDocument,
    resubmitVerification
);

// Student Discovery
router.get("/discover", protect, discoverStudents);
router.get("/profile/:studentId", protect, getPublicStudentProfile);
router.get("/profile/photo/:filename", protect, getStudentPhoto);

export default router;