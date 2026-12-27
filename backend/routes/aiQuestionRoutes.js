const express = require("express");
const router = express.Router();

const {
    generateAIQuestions,
    saveApprovedQuestions
} = require("../controllers/aiQuestionController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Generate AI Questions - Instructor only
router.post(
    "/generate",
    verifyToken,
    authorizeRole("instructor"),
    generateAIQuestions
);

// Save Instructor-Approved Questions - Instructor only
router.post(
    "/save-approved",
    verifyToken,
    authorizeRole("instructor"),
    saveApprovedQuestions
);

module.exports = router;