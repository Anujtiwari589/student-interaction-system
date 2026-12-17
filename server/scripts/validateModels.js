
import mongoose from "mongoose";

import User from "../models/User.js";
import Student from "../models/Student.js";
import Verification from "../models/Verification.js";

const testModels = async () => {
    try {
        // Test 1: User Model
        const user = new User({
            enrollmentNumber: "SIRTE2026001",
            password: "TestPass123"
        });

        await user.validate();

        console.log("User Model: PASSED");

        // Test 2: Student Model
        const student = new Student({
            userId: user._id,
            fullName: "Test Student",
            department: "Engineering",
            branch: "Computer Science",
            academicYear: 2,
            semester: 4,
            skills: ["Python", "JavaScript"],
            interests: ["Web Development", "AI"]
        });

        await student.validate();

        console.log("Student Model: PASSED");

        // Test 3: Verification Model
        const verification = new Verification({
            userId: user._id,
            documentReference: "private/test-document"
        });

        await verification.validate();

        console.log("Verification Model: PASSED");

        // Test 4: Invalid User
        const invalidUser = new User({
            enrollmentNumber: "TEST002",
            password: "123"
        });

        try {
            await invalidUser.validate();
            console.log("Invalid User: FAILED");
        } catch (error) {
            console.log("Invalid User: PASSED (Validation rejected)");
        }

        console.log("\nAll model validation tests completed.");

    } catch (error) {
        console.error("Model Testing Error:", error);
    } finally {
        await mongoose.disconnect();
    }
};

testModels();
