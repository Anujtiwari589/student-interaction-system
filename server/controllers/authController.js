import fs from "fs/promises";
import StudentVerification from "../models/StudentVerification.js";
import User from "../models/User.js";
import Student from "../models/Student.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// Student Registration

export const registerStudent = async (req, res) => {
    let createdUser = null;
    let createdStudent = null;
    let uploadedFilePath = req.file?.path;

    try {
        const {
            enrollmentNumber,
            password,
            fullName,
            department,
            branch,
            academicYear,
            semester
        } = req.body;

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "College ID verification document is required."
            });
        }

        if (
            !enrollmentNumber ||
            !password ||
            !fullName ||
            !department ||
            !branch ||
            academicYear === undefined ||
            semester === undefined
        ) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be provided."
            });
        }

        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const normalizedEnrollment = enrollmentNumber.trim().toUpperCase();

        if (!normalizedEnrollment) {
            return res.status(400).json({
                success: false,
                message: "Invalid enrollment number."
            });
        }

        const existingUser = await User.findOne({
            enrollmentNumber: normalizedEnrollment
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Enrollment number is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        createdUser = await User.create({
            enrollmentNumber: normalizedEnrollment,
            password: hashedPassword,
            role: "student",
            accountStatus: "pending"
        });

        createdStudent = await Student.create({
            userId: createdUser._id,
            fullName,
            department,
            branch,
            academicYear,
            semester
        });

        await StudentVerification.create({
            userId: createdUser._id,
            documentFilename: req.file.filename,
            status: "pending"
        });

        return res.status(201).json({
            success: true,
            message: "Registration submitted successfully. Your college ID is awaiting admin verification.",
            data: {
                userId: createdUser._id,
                enrollmentNumber: createdUser.enrollmentNumber,
                accountStatus: createdUser.accountStatus,
                verificationStatus: "pending"
            }
        });

    } catch (error) {
        // Roll back records if registration fails
        if (createdUser) {
            await StudentVerification.deleteOne({
                userId: createdUser._id
            }).catch(() => {});

            if (createdStudent) {
                await Student.deleteOne({
                    _id: createdStudent._id
                }).catch(() => {});
            }

            await User.findByIdAndDelete(createdUser._id)
                .catch(() => {});
        }

        // Remove uploaded document after failure
        if (uploadedFilePath) {
            await fs.unlink(uploadedFilePath).catch(() => {});
        }

        if (error.code === 11000) {
    console.error("Duplicate Key Error Details:", {
        keyPattern: error.keyPattern,
        keyValue: error.keyValue,
        message: error.message
    });

    const duplicateField = Object.keys(error.keyPattern || {})[0];

    return res.status(409).json({
        success: false,
        message:
            duplicateField === "enrollmentNumber"
                ? "Enrollment number is already registered."
                : `Duplicate value detected for field: ${duplicateField || "unknown"}.`
    });
}

        console.error("Registration Error:", error);

        if (
            error.name === "ValidationError" ||
            error.name === "CastError"
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Registration failed. Please try again."
        });
    }
};

// Student Login

export const loginStudent = async (req, res) => {
    try {
        const { enrollmentNumber, password } = req.body;

        // 1. Validate input
        if (
            typeof enrollmentNumber !== "string" ||
            !enrollmentNumber.trim() ||
            typeof password !== "string" ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Enrollment number and password are required."
            });
        }

        // 2. Find user
        const user = await User.findOne({
            enrollmentNumber: enrollmentNumber.trim().toUpperCase()
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid enrollment number or password."
            });
        }

        // 3. Verify password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid enrollment number or password."
            });
        }

        // 4. Check account status
        if (user.accountStatus === "pending") {
            return res.status(403).json({
                success: false,
                accountStatus: "pending",
                message: "Your account is awaiting admin approval."
            });
        }

        if (user.accountStatus === "rejected") {
            if (user.role !== "student") {
    return res.status(403).json({
        success: false,
        message: "Only student accounts can resubmit verification."
    });
}
    const verification = await StudentVerification.findOne({
        userId: user._id
    }).select("status rejectionReason");

    if (!verification || verification.status !== "rejected") {
        return res.status(403).json({
            success: false,
            accountStatus: "rejected",
            message: "Rejected verification record not found. Please contact admin."
        });
    }

    // Generate restricted-purpose token
    const resubmissionToken = jwt.sign(
        {
            userId: user._id.toString(),
            role: "student",
            purpose: "verification_resubmission"
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "15m"
        }
    );

    return res.status(200).json({
        success: true,
        accountStatus: "rejected",
        verificationStatus: verification.status,
        rejectionReason:
            verification.rejectionReason ||
            "No rejection reason was provided. Please contact your college administrator.",
        message: "Your college ID verification was rejected. You can resubmit your document.",
        resubmissionToken
    });
}

        // 5. Generate JWT only for active accounts
        if (user.accountStatus !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account cannot access VibeMeta."
            });
        }

        const token = jwt.sign(
            {
                userId: user._id.toString(),
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        );

        // 6. Send response
        return res.status(200).json({
            success: true,
            message: "Login successful.",
            token,
            user: {
                id: user._id,
                enrollmentNumber: user.enrollmentNumber,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};
