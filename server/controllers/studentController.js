import fs from "fs/promises";
import path from "path";
import Student from "../models/Student.js";
import mongoose from "mongoose";
import User from "../models/User.js";
import StudentVerification from "../models/StudentVerification.js";

export const getMyProfile = async (req, res) => {
    try {
        // Find profile using authenticated user's ID
        const student = await Student.findOne({
            userId: req.user.id
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Student profile fetched successfully.",
            profile: student
        });

    } catch (error) {
        console.error("Get Profile Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch student profile."
        });
    }
};


export const updateMyProfile = async (req, res) => {
    try {
        const student = await Student.findOne({
            userId: req.user.id
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found."
            });
        }

        // Only these fields can be updated
        const allowedFields = [
            "fullName",
            "bio",
            "department",
            "branch",
            "academicYear",
            "semester",
            "skills",
            "interests",
            "projects",
            "achievements"
        ];

        let updated = false;

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                student[field] = req.body[field];
                updated = true;
            }
        }

        // Update privacy settings separately
        if (req.body.privacy !== undefined) {
            if (
                !req.body.privacy ||
                typeof req.body.privacy !== "object" ||
                Array.isArray(req.body.privacy)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid privacy settings."
                });
            }

            const allowedPrivacyFields = [
                "profileVisibility",
                "showAcademicDetails",
                "allowDiscovery"
            ];

            const currentPrivacy = student.privacy.toObject();

            for (const field of allowedPrivacyFields) {
                if (req.body.privacy[field] !== undefined) {
                    currentPrivacy[field] = req.body.privacy[field];
                    updated = true;
                }
            }

            student.privacy = currentPrivacy;
        }

        if (!updated) {
            return res.status(400).json({
                success: false,
                message: "No valid profile fields provided."
            });
        }

        await student.save();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully.",
            profile: student
        });

    } catch (error) {
        console.error("Update Profile Error:", error);

        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to update student profile."
        });
    }
};


export const updatePrivacySettings = async (req, res) => {
    try {
        const student = await Student.findOne({
            userId: req.user.id
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found."
            });
        }

        const {
            profileVisibility,
            showAcademicDetails,
            allowDiscovery
        } = req.body;

        // Validate profile visibility
        if (
            profileVisibility !== undefined &&
            !["public", "private"].includes(profileVisibility)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid profile visibility."
            });
        }

        // Validate boolean fields
        if (
            showAcademicDetails !== undefined &&
            typeof showAcademicDetails !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "showAcademicDetails must be boolean."
            });
        }

        if (
            allowDiscovery !== undefined &&
            typeof allowDiscovery !== "boolean"
        ) {
            return res.status(400).json({
                success: false,
                message: "allowDiscovery must be boolean."
            });
        }

        if (
            profileVisibility === undefined &&
            showAcademicDetails === undefined &&
            allowDiscovery === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "At least one privacy setting is required."
            });
        }

        if (profileVisibility !== undefined) {
            student.privacy.profileVisibility = profileVisibility;
        }

        if (showAcademicDetails !== undefined) {
            student.privacy.showAcademicDetails = showAcademicDetails;
        }

        if (allowDiscovery !== undefined) {
            student.privacy.allowDiscovery = allowDiscovery;
        }

        await student.save();

        return res.status(200).json({
            success: true,
            message: "Privacy settings updated successfully.",
            privacy: student.privacy
        });

    } catch (error) {
        console.error("Privacy Update Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update privacy settings."
        });
    }
};


export const uploadStudentPhoto = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please select a profile photo."
            });
        }

        const student = await Student.findOne({
            userId: req.user.id
        });

        if (!student) {
            // Remove uploaded file if profile does not exist
            await fs.unlink(req.file.path);

            return res.status(404).json({
                success: false,
                message: "Student profile not found."
            });
        }

        // Save only the unique filename in MongoDB
        const previousPhoto = student.profilePhoto;

        student.profilePhoto = req.file.filename;

        await student.save();

        // Remove previous photo after successful update
        if (previousPhoto) {
            const oldFilename = path.basename(previousPhoto);

            const oldPhotoPath = path.join(
                process.cwd(),
                "uploads",
                "profile-photos",
                oldFilename
            );

            if (oldFilename === previousPhoto) {
                await fs.unlink(oldPhotoPath).catch(() => {});
            }
        }

        return res.status(200).json({
            success: true,
            message: "Profile photo uploaded successfully.",
            profilePhoto: student.profilePhoto
        });

    } catch (error) {
        // Remove newly uploaded file if database update fails
        if (req.file?.path) {
            await fs.unlink(req.file.path).catch(() => {});
        }

        console.error("Profile Photo Upload Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to upload profile photo."
        });
    }
};


export const getStudentPhoto = async (req, res) => {
    try {
        const { filename } = req.params;

        // Prevent path traversal
        if (!filename || path.basename(filename) !== filename) {
            return res.status(400).json({
                success: false,
                message: "Invalid photo filename."
            });
        }

        const student = await Student.findOne({
            profilePhoto: filename
        });

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Profile photo not found."
            });
        }

        const isOwner = student.userId.toString() === req.user.id;

        const isPubliclyVisible =
            student.privacy?.profileVisibility === "public" &&
            student.privacy?.allowDiscovery === true;

        if (!isOwner && !isPubliclyVisible) {
            return res.status(403).json({
                success: false,
                message: "You are not allowed to view this photo."
            });
        }

        const photoPath = path.join(
            process.cwd(),
            "uploads",
            "profile-photos",
            filename
        );

        await fs.access(photoPath);

        res.setHeader("Cache-Control", "private, no-store");

        return res.sendFile(photoPath);

    } catch (error) {
        if (error.code === "ENOENT") {
            return res.status(404).json({
                success: false,
                message: "Profile photo file not found."
            });
        }

        console.error("Get Student Photo Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch profile photo."
        });
    }
};


const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

export const discoverStudents = async (req, res) => {
    try {
        const {
            search,
            department,
            branch,
            skill,
            interest
        } = req.query;

        // Pagination validation
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const skip = (page - 1) * limit;

        // Base privacy filters
        const studentMatch = {
            userId: {
                $ne: new mongoose.Types.ObjectId(req.user.id)
            },
            "privacy.profileVisibility": "public",
            "privacy.allowDiscovery": true
        };

        // Optional search filter
        if (search?.trim()) {
            const searchRegex = new RegExp(
                escapeRegex(search.trim()),
                "i"
            );

            studentMatch.$or = [
                { fullName: searchRegex },
                { department: searchRegex },
                { branch: searchRegex },
                { skills: searchRegex },
                { interests: searchRegex }
            ];
        }

        // Optional department filter
        if (department?.trim()) {
            studentMatch.department = {
                $regex: `^${escapeRegex(department.trim())}$`,
                $options: "i"
            };
        }

        // Optional branch filter
        if (branch?.trim()) {
            studentMatch.branch = {
                $regex: `^${escapeRegex(branch.trim())}$`,
                $options: "i"
            };
        }

        // Optional skill filter
        if (skill?.trim()) {
            studentMatch.skills = {
                $regex: escapeRegex(skill.trim()),
                $options: "i"
            };
        }

        // Optional interest filter
        if (interest?.trim()) {
            studentMatch.interests = {
                $regex: escapeRegex(interest.trim()),
                $options: "i"
            };
        }

        // Optional academic year filter
        if (req.query.academicYear !== undefined) {
            const academicYear = Number(req.query.academicYear);

            if (
                !Number.isInteger(academicYear) ||
                academicYear < 1 ||
                academicYear > 6
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid academic year."
                });
            }

            studentMatch.academicYear = academicYear;
        }

        const result = await Student.aggregate([
            {
                $match: studentMatch
            },
            {
                $lookup: {
                    from: "users",
                    localField: "userId",
                    foreignField: "_id",
                    as: "user"
                }
            },
            {
                $unwind: "$user"
            },
            {
                $match: {
                    "user.accountStatus": "active",
                    "user.role": "student"
                }
            },
            {
                $sort: {
                    createdAt: -1
                }
            },
            {
                $facet: {
                    students: [
                        { $skip: skip },
                        { $limit: limit },
                        {
                            $project: {
                                fullName: 1,
                                profilePhoto: 1,
                                bio: 1,
                                skills: 1,
                                interests: 1,
                                projects: 1,
                                achievements: 1,

                                department: {
                                    $cond: [
                                        {
                                            $eq: [
                                                "$privacy.showAcademicDetails",
                                                true
                                            ]
                                        },
                                        "$department",
                                        null
                                    ]
                                },

                                branch: {
                                    $cond: [
                                        {
                                            $eq: [
                                                "$privacy.showAcademicDetails",
                                                true
                                            ]
                                        },
                                        "$branch",
                                        null
                                    ]
                                },

                                academicYear: {
                                    $cond: [
                                        {
                                            $eq: [
                                                "$privacy.showAcademicDetails",
                                                true
                                            ]
                                        },
                                        "$academicYear",
                                        null
                                    ]
                                },

                                semester: {
                                    $cond: [
                                        {
                                            $eq: [
                                                "$privacy.showAcademicDetails",
                                                true
                                            ]
                                        },
                                        "$semester",
                                        null
                                    ]
                                }
                            }
                        }
                    ],
                    totalCount: [
                        { $count: "count" }
                    ]
                }
            }
        ]);

        const students = result[0]?.students || [];
        const totalStudents = result[0]?.totalCount[0]?.count || 0;

        return res.status(200).json({
            success: true,
            message: "Students discovered successfully.",
            pagination: {
                currentPage: page,
                limit,
                totalStudents,
                totalPages: Math.ceil(totalStudents / limit)
            },
            students
        });

    } catch (error) {
        console.error("Student Discovery Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to discover students."
        });
    }
};

export const getPublicStudentProfile = async (req, res) => {
    try {
        const { studentId } = req.params;

        // Validate MongoDB ID
        if (!mongoose.Types.ObjectId.isValid(studentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        // Find only discoverable public profiles
        const student = await Student.findOne({
            _id: studentId,
            userId: { $ne: req.user.id },
            "privacy.profileVisibility": "public",
            "privacy.allowDiscovery": true
        })
        .select(
            "fullName profilePhoto bio department branch academicYear semester skills interests projects achievements privacy userId"
        )
        .populate({
            path: "userId",
            select: "accountStatus role"
        });

        if (
            !student ||
            !student.userId ||
            student.userId.accountStatus !== "active" ||
            student.userId.role !== "student"
        ) {
            return res.status(404).json({
                success: false,
                message: "Student profile not found."
            });
        }

       
const profile = {
    userId: student.userId._id,
    fullName: student.fullName,
    profilePhoto: student.profilePhoto,
    bio: student.bio,
    skills: student.skills,
    interests: student.interests,
    projects: student.projects,
    achievements: student.achievements
};


        // Show academic information only when permitted
        if (student.privacy.showAcademicDetails) {
            profile.department = student.department;
            profile.branch = student.branch;
            profile.academicYear = student.academicYear;
            profile.semester = student.semester;
        }

        return res.status(200).json({
            success: true,
            message: "Public student profile fetched successfully.",
            profile
        });

    } catch (error) {
        console.error("Public Profile Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch student profile."
        });
    }
};

export const resubmitVerification = async (req, res) => {
    let verification = null;
    let previousData = null;
    let verificationUpdated = false;

    const uploadedFilePath = req.file?.path;

    try {
        // 1. Check uploaded document
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Please upload your college ID document."
            });
        }

        // 2. Find authenticated student
        const user = await User.findOne({
            _id: req.user.id,
            role: "student"
        });

        if (!user) {
            await fs.unlink(uploadedFilePath).catch(() => {});

            return res.status(404).json({
                success: false,
                message: "Student account not found."
            });
        }

        // 3. Only rejected students can resubmit
        if (user.accountStatus !== "rejected") {
            await fs.unlink(uploadedFilePath).catch(() => {});

            return res.status(400).json({
                success: false,
                message: "Only rejected students can resubmit verification."
            });
        }

        // 4. Find existing verification record
        verification = await StudentVerification.findOne({
            userId: user._id
        }).select("+documentFilename");

        if (!verification || verification.status !== "rejected") {
            await fs.unlink(uploadedFilePath).catch(() => {});

            return res.status(404).json({
                success: false,
                message: "Rejected verification record not found."
            });
        }

        // 5. Store previous data for rollback
        previousData = {
            documentFilename: verification.documentFilename,
            status: verification.status,
            reviewedBy: verification.reviewedBy,
            reviewedAt: verification.reviewedAt,
            rejectionReason: verification.rejectionReason
        };

        // 6. Update existing verification record
        verification.documentFilename = req.file.filename;
        verification.status = "pending";
        verification.reviewedBy = null;
        verification.reviewedAt = null;
        verification.rejectionReason = "";

        await verification.save();
        verificationUpdated = true;

        // 7. Change account status back to pending
        const userUpdate = await User.updateOne(
            {
                _id: user._id,
                accountStatus: "rejected"
            },
            {
                $set: {
                    accountStatus: "pending"
                }
            }
        );

        if (userUpdate.modifiedCount !== 1) {
            Object.assign(verification, previousData);
            await verification.save();

            verificationUpdated = false;

            await fs.unlink(uploadedFilePath).catch(() => {});

            return res.status(409).json({
                success: false,
                message: "Account status changed. Please try again."
            });
        }

        // 8. Delete old document after successful update
        const oldFilename = path.basename(
            previousData.documentFilename
        );

        if (oldFilename === previousData.documentFilename) {
            const oldDocumentPath = path.join(
                process.cwd(),
                "uploads",
                "verification-documents",
                oldFilename
            );

            await fs.unlink(oldDocumentPath).catch(() => {});
        }

        return res.status(200).json({
            success: true,
            message: "Verification resubmitted successfully. Await admin approval.",
            accountStatus: "pending",
            verificationStatus: "pending"
        });

    } catch (error) {
        // Roll back verification changes if necessary
        if (verificationUpdated && verification && previousData) {
            Object.assign(verification, previousData);
            await verification.save().catch(() => {});
        }

        // Remove newly uploaded document on failure
        if (uploadedFilePath) {
            await fs.unlink(uploadedFilePath).catch(() => {});
        }

        console.error("Verification Resubmission Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to resubmit verification. Please try again."
        });
    }
};
