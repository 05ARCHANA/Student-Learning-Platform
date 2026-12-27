const express = require("express");
const router = express.Router();

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// ==================================
// PROTECTED PROFILE
// ==================================

router.get("/profile", verifyToken, (req, res) => {
    res.status(200).json({
        message: "Access granted. You are authenticated!",
        user: req.user
    });
});

// ==================================
// STUDENT DASHBOARD
// ==================================

router.get(
    "/student-dashboard",
    verifyToken,
    authorizeRole("student"),
    (req, res) => {
        res.status(200).json({
            message: "Welcome to the Student Dashboard!",
            role: "student",
            user: req.user
        });
    }
);

// ==================================
// INSTRUCTOR DASHBOARD
// ==================================

router.get(
    "/instructor-dashboard",
    verifyToken,
    authorizeRole("instructor"),
    (req, res) => {
        res.status(200).json({
            message: "Welcome to the Instructor Dashboard!",
            role: "instructor",
            user: req.user
        });
    }
);

// ==================================
// ADMIN DASHBOARD
// ==================================

router.get(
    "/admin-dashboard",
    verifyToken,
    authorizeRole("admin"),
    (req, res) => {
        res.status(200).json({
            message: "Welcome to the Admin Dashboard!",
            role: "admin",
            user: req.user
        });
    }
);

module.exports = router;