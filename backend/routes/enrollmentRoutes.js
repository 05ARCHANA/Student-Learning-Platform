const express = require("express");
const router = express.Router();

const {
    enrollStudent,
    getMyEnrollments,
    getCourseStudents
} = require("../controllers/enrollmentController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Student enrolls in a course
router.post(
    "/",
    verifyToken,
    authorizeRole("student"),
    enrollStudent
);

// Student views enrolled courses
router.get(
    "/my-enrollments",
    verifyToken,
    authorizeRole("student"),
    getMyEnrollments
);

// Instructor views students enrolled in their course
router.get(
    "/course/:course_id/students",
    verifyToken,
    authorizeRole("instructor"),
    getCourseStudents
);

module.exports = router;