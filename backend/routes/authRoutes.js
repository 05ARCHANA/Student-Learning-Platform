const express = require("express");
const router = express.Router();

const {
    registerUser,
    createInstructor,
    loginUser
} = require("../controllers/authController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// Student Registration
router.post("/register", registerUser);

// User Login - All roles
router.post("/login", loginUser);

// Create Instructor - Admin only
router.post(
    "/create-instructor",
    verifyToken,
    authorizeRole("admin"),
    createInstructor
);

module.exports = router;