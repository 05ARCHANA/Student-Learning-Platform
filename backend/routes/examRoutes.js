const express = require("express");
const router = express.Router();

const {
    createExam,
    getMyExams,
    publishExam,
    getAvailableExams,
    startExam,
    getAttemptQuestions,
    submitExam,
    getMyResult,
    getTopicAnalytics,
    getAllMyResults,
    getCoursePerformance,
    deleteExam
} = require("../controllers/examController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Create Exam
router.post(
    "/",
    verifyToken,
    authorizeRole("instructor"),
    createExam
);

// Get Instructor's Exams
router.get(
    "/my-exams",
    verifyToken,
    authorizeRole("instructor"),
    getMyExams
);

// Get Course Performance - Instructor
router.get(
    "/course/:course_id/performance",
    verifyToken,
    authorizeRole("instructor"),
    getCoursePerformance
);

// Get All Results for Student
router.get(
    "/my-results",
    verifyToken,
    authorizeRole("student"),
    getAllMyResults
);

// Publish Exam
router.put(
    "/:exam_id/publish",
    verifyToken,
    authorizeRole("instructor"),
    publishExam
);

// Get Available Exams
router.get(
    "/available",
    verifyToken,
    authorizeRole("student"),
    getAvailableExams
);

// Start Exam
router.post(
    "/:exam_id/start",
    verifyToken,
    authorizeRole("student"),
    startExam
);

// Get Attempt Questions
router.get(
    "/attempt/:attempt_id/questions",
    verifyToken,
    authorizeRole("student"),
    getAttemptQuestions
);

// Submit Exam
router.post(
    "/attempt/:attempt_id/submit",
    verifyToken,
    authorizeRole("student"),
    submitExam
);

// Get Student Result
router.get(
    "/attempt/:attempt_id/result",
    verifyToken,
    authorizeRole("student"),
    getMyResult
);

// Get Topic Analytics
router.get(
    "/attempt/:attempt_id/analytics",
    verifyToken,
    authorizeRole("student"),
    getTopicAnalytics
);
// Delete Exam - Instructor
router.delete(
    "/:exam_id",
    verifyToken,
    authorizeRole("instructor"),
    deleteExam
);

module.exports = router;