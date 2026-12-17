
import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
    {
        // Link with User Account
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true
        },

        // Basic Profile
        fullName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 60
        },

        profilePhoto: {
            type: String,
            default: ""
        },

        bio: {
            type: String,
            maxlength: 250,
            default: ""
        },

        // Academic Information
        department: {
            type: String,
            required: true,
            trim: true
        },

        branch: {
            type: String,
            required: true,
            trim: true
        },

        academicYear: {
            type: Number,
            required: true,
            min: 1,
            max: 6
        },

        semester: {
            type: Number,
            required: true,
            min: 1,
            max: 12
        },

        // Professional Information
        skills: {
            type: [String],
            default: []
        },

        interests: {
            type: [String],
            default: []
        },

        projects: {
            type: [
                {
                    title: {
                        type: String,
                        required: true,
                        trim: true
                    },
                    description: {
                        type: String,
                        maxlength: 500
                    },
                    projectLink: {
                        type: String,
                        default: ""
                    }
                }
            ],
            default: []
        },

        achievements: {
            type: [String],
            default: []
        },

        // Privacy Settings
        privacy: {
            profileVisibility: {
                type: String,
                enum: ["public", "private"],
                default: "public"
            },

            showAcademicDetails: {
                type: Boolean,
                default: true
            },

            allowDiscovery: {
                type: Boolean,
                default: true
            }
        }
    },
    {
        timestamps: true
    }
);

const Student = mongoose.model("Student", studentSchema);

export default Student;
