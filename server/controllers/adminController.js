import mongoose from "mongoose";
import fs from "fs";
import path from "path";

import User from "../models/User.js";
import Student from "../models/Student.js";
import StudentVerification from "../models/StudentVerification.js";

// GET ALL PENDING STUDENT VERIFICATIONS
export const getPendingVerifications = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);

        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const skip = (page - 1) * limit;

        const [verifications, totalCount] = await Promise.all([
           StudentVerification.find({ status: "pending" })
    .select("userId status createdAt updatedAt")
    .populate({
        path: "userId",
        select: "enrollmentNumber accountStatus role"
    })
    .sort({ updatedAt: -1 })
        .skip(skip)
                .limit(limit)
                .lean(),

            StudentVerification.countDocuments({ status: "pending" })
        ]);

        const validVerifications = verifications.filter(
            (item) =>
                item.userId &&
                item.userId.accountStatus === "pending" &&
                item.userId.role === "student"
        );

        const userIds = validVerifications.map(
            (item) => item.userId._id
        );

        const students = await Student.find({
            userId: { $in: userIds }
        })
            .select(
                "userId fullName department branch academicYear semester"
            )
            .lean();

        const studentMap = new Map(
            students.map((student) => [
                student.userId.toString(),
                student
            ])
        );

        const pendingRequests = validVerifications.map((item) => {
            const student = studentMap.get(
                item.userId._id.toString()
            );

            return {
                verificationId: item._id,
                enrollmentNumber: item.userId.enrollmentNumber,
                fullName: student?.fullName || "Unknown Student",
                department: student?.department || "",
                branch: student?.branch || "",
                academicYear: student?.academicYear || null,
                semester: student?.semester || null,
                status: item.status,
                submittedAt: item.updatedAt
            };
        });

        return res.status(200).json({
            success: true,
            message: "Pending verifications fetched successfully.",
            pagination: {
                currentPage: page,
                limit,
                totalRequests: totalCount,
                totalPages: Math.ceil(totalCount / limit)
            },
            verifications: pendingRequests
        });

    } catch (error) {
        console.error("Pending Verification Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch pending verifications."
        });
    }
};


// GET ALL STUDENT ACCOUNTS + DASHBOARD STATISTICS
export const getStudentManagement = async (req, res) => {
    try {
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);

        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const skip = (page - 1) * limit;

        const allowedStatuses = ["pending", "active", "rejected"];
        const status = req.query.status;

        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid account status."
            });
        }

        const search = (req.query.search || "").trim();

        if (typeof search !== "string" || search.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Invalid search query."
            });
        }

        const userFilter = {
            role: "student"
        };

        if (status) {
            userFilter.accountStatus = status;
        }

        // Search by student name or enrollment number
        if (search) {
            const escapedSearch = search.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            const searchRegex = new RegExp(escapedSearch, "i");

            const matchingProfiles = await Student.find({
                fullName: searchRegex
            })
                .select("userId")
                .lean();

            const matchingUserIds = matchingProfiles.map(
                (profile) => profile.userId
            );

            userFilter.$or = [
                { enrollmentNumber: searchRegex },
                { _id: { $in: matchingUserIds } }
            ];
        }

        const [
            totalStudents,
            pendingCount,
            activeCount,
            rejectedCount,
            users,
            filteredCount
        ] = await Promise.all([
            User.countDocuments({ role: "student" }),

            User.countDocuments({
                role: "student",
                accountStatus: "pending"
            }),

            User.countDocuments({
                role: "student",
                accountStatus: "active"
            }),

            User.countDocuments({
                role: "student",
                accountStatus: "rejected"
            }),

            User.find(userFilter)
                .select("enrollmentNumber accountStatus createdAt")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            User.countDocuments(userFilter)
        ]);

        const userIds = users.map((user) => user._id);

        const profiles = await Student.find({
            userId: { $in: userIds }
        })
            .select(
                "userId fullName department branch academicYear semester profilePhoto"
            )
            .lean();

        const profileMap = new Map(
            profiles.map((profile) => [
                profile.userId.toString(),
                profile
            ])
        );

        const students = users.map((user) => {
            const profile = profileMap.get(user._id.toString());

            return {
                userId: user._id,
                enrollmentNumber: user.enrollmentNumber,
                accountStatus: user.accountStatus,
                registeredAt: user.createdAt,
                fullName: profile?.fullName || "Profile not available",
                department: profile?.department || "",
                branch: profile?.branch || "",
                academicYear: profile?.academicYear || null,
                semester: profile?.semester || null,
                profilePhoto: profile?.profilePhoto || ""
            };
        });

        return res.status(200).json({
            success: true,
            statistics: {
                totalStudents,
                pendingCount,
                activeCount,
                rejectedCount
            },
            pagination: {
                currentPage: page,
                limit,
                totalStudents: filteredCount,
                totalPages: Math.ceil(filteredCount / limit)
            },
            students
        });

    } catch (error) {
        console.error("Student Management Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch student accounts."
        });
    }
};


// GET COMPLETE STUDENT PROFILE - ADMIN ONLY
export const getStudentProfileDetails = async (req, res) => {
    try {
        const { userId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        const user = await User.findOne({
            _id: userId,
            role: "student"
        })
            .select("enrollmentNumber accountStatus createdAt")
            .lean();

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Student account not found."
            });
        }

        const student = await Student.findOne({
            userId: user._id
        })
            .select(
                "fullName profilePhoto bio department branch academicYear semester skills interests projects achievements createdAt updatedAt"
            )
            .lean();

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Student profile fetched successfully.",
            student: {
                userId: user._id,
                enrollmentNumber: user.enrollmentNumber,
                accountStatus: user.accountStatus,
                registeredAt: user.createdAt,

                fullName: student.fullName || "",
                profilePhoto: student.profilePhoto || "",
                bio: student.bio || "",

                department: student.department || "",
                branch: student.branch || "",
                academicYear: student.academicYear || null,
                semester: student.semester || null,

                skills: student.skills || [],
                interests: student.interests || [],
                projects: student.projects || [],
                achievements: student.achievements || [],

                profileCreatedAt: student.createdAt || null,
                profileUpdatedAt: student.updatedAt || null
            }
        });

    } catch (error) {
        console.error("Student Profile Details Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch student profile details."
        });
    }
};


const getVerificationRecord = async (verificationId) => {
    if (!mongoose.Types.ObjectId.isValid(verificationId)) {
        return null;
    }

    return StudentVerification.findById(verificationId)
        .select("+documentFilename");
};


// VIEW COLLEGE ID DOCUMENT - ADMIN ONLY
export const viewVerificationDocument = async (req, res) => {
    try {
        const verification = await getVerificationRecord(
            req.params.verificationId
        );

        if (!verification) {
            return res.status(404).json({
                success: false,
                message: "Verification record not found."
            });
        }

        const filename = path.basename(
            verification.documentFilename
        );

        const uploadDirectory = path.resolve(
            process.cwd(),
            "uploads",
            "verification-documents"
        );

        const filePath = path.resolve(
            uploadDirectory,
            filename
        );

        // Prevent path traversal
        if (path.dirname(filePath) !== uploadDirectory) {
            return res.status(400).json({
                success: false,
                message: "Invalid document path."
            });
        }

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "Verification document not found on server."
            });
        }

        res.setHeader("X-Content-Type-Options", "nosniff");

        res.setHeader(
            "Content-Disposition",
            'inline; filename="college-id-document"'
        );

        return res.sendFile(filePath, (error) => {
            if (error && !res.headersSent) {
                console.error("Document View Error:", error);

                res.status(500).json({
                    success: false,
                    message: "Unable to open verification document."
                });
            }
        });

    } catch (error) {
        console.error("View Document Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to view verification document."
        });
    }
};


// APPROVE STUDENT
export const approveStudent = async (req, res) => {
    try {
        const verification = await getVerificationRecord(
            req.params.verificationId
        );

        if (!verification) {
            return res.status(404).json({
                success: false,
                message: "Verification record not found."
            });
        }

        if (verification.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "This verification has already been reviewed."
            });
        }

        const user = await User.findById(verification.userId);

        if (!user || user.role !== "student") {
            return res.status(404).json({
                success: false,
                message: "Student account not found."
            });
        }

        if (user.accountStatus !== "pending") {
            return res.status(400).json({
                success: false,
                message: "Student account is not pending."
            });
        }

        verification.status = "approved";
        verification.reviewedBy = req.user.id;
        verification.reviewedAt = new Date();
        verification.rejectionReason = "";

        await verification.save();

        user.accountStatus = "active";
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Student approved successfully. Account is now active."
        });

    } catch (error) {
        console.error("Approve Student Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to approve student."
        });
    }
};


// REJECT STUDENT
export const rejectStudent = async (req, res) => {
    try {
        const { rejectionReason } = req.body;

if (
    !rejectionReason ||
    typeof rejectionReason !== "string" ||
    !rejectionReason.trim()
) {
    return res.status(400).json({
        success: false,
        message: "Rejection reason is required."
    });
}

if (rejectionReason.trim().length > 500) {
    return res.status(400).json({
        success: false,
        message: "Rejection reason cannot exceed 500 characters."
    });
}

        const verification = await getVerificationRecord(
            req.params.verificationId
        );

        if (!verification) {
            return res.status(404).json({
                success: false,
                message: "Verification record not found."
            });
        }

        if (verification.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "This verification has already been reviewed."
            });
        }

        const user = await User.findById(verification.userId);

        if (!user || user.role !== "student") {
            return res.status(404).json({
                success: false,
                message: "Student account not found."
            });
        }

        if (user.accountStatus !== "pending") {
            return res.status(400).json({
                success: false,
                message: "Student account is not pending."
            });
        }

        verification.status = "rejected";
        verification.reviewedBy = req.user.id;
        verification.reviewedAt = new Date();
        verification.rejectionReason = rejectionReason.trim();

        await verification.save();

        user.accountStatus = "rejected";
        await user.save();

        return res.status(200).json({
            success: true,
            message: "Student verification rejected successfully."
        });

    } catch (error) {
        console.error("Reject Student Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to reject student."
        });
    }
};
