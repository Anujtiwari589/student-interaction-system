
import mongoose from "mongoose";

const verificationSchema = new mongoose.Schema(
    {
        // Student account reference
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        // Private document storage reference
        documentReference: {
            type: String,
            required: true
        },

        // Verification status
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending"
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

        rejectionReason: {
            type: String,
            default: "",
            maxlength: 300
        }
    },
    {
        timestamps: true
    }
);

const Verification = mongoose.model(
    "Verification",
    verificationSchema
);

export default Verification;
