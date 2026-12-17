
import jwt from "jsonwebtoken";
import User from "../models/User.js";

// NORMAL AUTHENTICATION
const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please login."
            });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Reject restricted-purpose tokens
        if (decoded.purpose) {
            return res.status(403).json({
                success: false,
                message: "This token cannot access this resource."
            });
        }

        const user = await User.findById(decoded.userId)
            .select("_id enrollmentNumber role accountStatus");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User account not found."
            });
        }

        if (user.accountStatus !== "active") {
            return res.status(403).json({
                success: false,
                message: "Your account is not active."
            });
        }

        req.user = {
            id: user._id,
            enrollmentNumber: user.enrollmentNumber,
            role: user.role
        };

        next();

    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({
                success: false,
                message: "Token expired. Please login again."
            });
        }

        if (error.name === "JsonWebTokenError") {
            return res.status(401).json({
                success: false,
                message: "Invalid authentication token."
            });
        }

        console.error("Authentication Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};


// RESTRICTED AUTHENTICATION FOR RESUBMISSION
export const protectVerificationResubmission = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Resubmission authentication required."
            });
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        if (
            decoded.purpose !== "verification_resubmission" ||
            decoded.role !== "student"
        ) {
            return res.status(403).json({
                success: false,
                message: "Invalid resubmission token."
            });
        }

        const user = await User.findById(decoded.userId)
            .select("_id enrollmentNumber role accountStatus");

        if (
            !user ||
            user.role !== "student" ||
            user.accountStatus !== "rejected"
        ) {
            return res.status(403).json({
                success: false,
                message: "Your account is not eligible for resubmission."
            });
        }

        req.user = {
            id: user._id,
            enrollmentNumber: user.enrollmentNumber,
            role: user.role
        };

        next();

    } catch (error) {
        if (
            error.name === "TokenExpiredError" ||
            error.name === "JsonWebTokenError"
        ) {
            return res.status(401).json({
                success: false,
                message: "Invalid or expired resubmission token. Please login again."
            });
        }

        console.error("Resubmission Authentication Error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error."
        });
    }
};


// ROLE AUTHORIZATION
export const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to access this resource."
            });
        }

        next();
    };
};

export default protect;
