const express = require("express");
const router = express.Router();

const {
    createQuestion,
    getMyQuestions
} = require("../controllers/questionController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Create Question - Instructor only
router.post(
    "/",
    verifyToken,
    authorizeRole("instructor"),
    createQuestion
);

// Get Instructor's Questions - Instructor only
router.get(
    "/my-questions",
    verifyToken,
    authorizeRole("instructor"),
    getMyQuestions
);

module.exports = router;