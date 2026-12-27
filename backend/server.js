const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./config/db");

// Import routes
const authRoutes = require("./routes/authRoutes");
const protectedRoutes = require("./routes/protectedRoutes");
const courseRoutes = require("./routes/courseRoutes");
const enrollmentRoutes = require("./routes/enrollmentRoutes");
const questionRoutes = require("./routes/questionRoutes");
const aiQuestionRoutes = require("./routes/aiQuestionRoutes");
const examRoutes = require("./routes/examRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const subjectRoutes = require("./routes/subjectRoutes");
const materialRoutes = require("./routes/materialRoutes");
const adminRoutes = require("./routes/adminRoutes");


// Initialize Express
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);

// Protected routes
app.use("/api", protectedRoutes);

// Course routes
app.use("/api/courses", courseRoutes);

// Enrollment routes
app.use("/api/enrollments", enrollmentRoutes);

// Question routes
app.use("/api/questions", questionRoutes);

// AI Question Generation routes
app.use("/api/ai-questions", aiQuestionRoutes);

// Exam Management routes
app.use("/api/exams", examRoutes);

// Recommendation routes
app.use("/api/recommendations", recommendationRoutes);

// Subject and Topic Management routes
app.use("/api/subjects", subjectRoutes);

// Learning Materials routes
app.use("/api/materials", materialRoutes);

// Admin Management routes
app.use("/api/admin", adminRoutes);

// Home route
app.get("/", (req, res) => {
    res.send("Student Learning Platform Backend is Running!");
});

// Database connection test
app.get("/api/db-test", async (req, res) => {
    try {
        const result = await pool.query("SELECT current_database()");

        res.status(200).json({
            message: "Database connection successful",
            database: result.rows[0].current_database
        });

    } catch (error) {
        console.error("Database test failed:", error.message);

        res.status(500).json({
            message: "Database connection failed"
        });
    }
});

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});