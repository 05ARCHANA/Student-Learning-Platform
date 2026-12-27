const express = require("express");
const router = express.Router();

const {
    createCourse,
    getAllCourses,
    getInstructorCourses,
    updateCourse,
    deleteCourse
} = require("../controllers/courseController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Create Course - Instructor only
router.post(
    "/",
    verifyToken,
    authorizeRole("instructor"),
    createCourse
);

// Get All Courses - All authenticated users
router.get(
    "/",
    verifyToken,
    authorizeRole("student", "instructor", "admin"),
    getAllCourses
);

// Get Instructor's Own Courses
router.get(
    "/my-courses",
    verifyToken,
    authorizeRole("instructor"),
    getInstructorCourses
);

// Update Course - Instructor only
router.put(
    "/:course_id",
    verifyToken,
    authorizeRole("instructor"),
    updateCourse
);

// Delete Course - Instructor and Admin
router.delete(
    "/:course_id",
    verifyToken,
    authorizeRole("instructor", "admin"),
    deleteCourse
);

module.exports = router;