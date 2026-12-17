
import mongoose from "mongoose";

const studentVerificationSchema = new mongoose.Schema(
    {
        // Student account reference
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        // Private document filename
        documentFilename: {
            type: String,
            required: true,
            select: false
        },

        // Verification status
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
            index: true
        },

        // Admin who reviewed the document
        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        reviewedAt: {
            type: Date,
            default: null
        },

        // Reason if verification is rejected
        rejectionReason: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

// Admin pending verification queries
studentVerificationSchema.index({
    status: 1,
    createdAt: -1
});

const StudentVerification = mongoose.model(
    "StudentVerification",
    studentVerificationSchema
);

export default StudentVerification;
