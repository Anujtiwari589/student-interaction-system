
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        // Login Identity
        enrollmentNumber: {
            type: String,
            required: [true, "Enrollment number is required"],
            unique: true,
            trim: true,
            uppercase: true
        },

        // Authentication
        password: {
            type: String,
            required: [true, "Password is required"],
            minlength: 8,
            select: false
        },

        // Account Role
        role: {
            type: String,
            enum: ["student", "admin"],
            default: "student"
        },

        // Account Access Control
        accountStatus: {
            type: String,
            enum: ["pending", "active", "rejected"],
            default: "pending"
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model("User", userSchema);

export default User;
