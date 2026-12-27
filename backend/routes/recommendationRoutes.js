const express = require("express");
const router = express.Router();

const {
    generateRecommendations
} = require("../controllers/recommendationController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Generate personalized recommendations for students
router.get(
    "/",
    verifyToken,
    authorizeRole("student"),
    generateRecommendations
);

module.exports = router;