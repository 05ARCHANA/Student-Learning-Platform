const express = require("express");
const router = express.Router();

const {
    getAllUsers,
    getDashboardStats,
    getUserById,
    blockUser,
    unblockUser
} = require("../controllers/adminController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");

// All admin routes require admin authentication
router.use(verifyToken, authorizeRole("admin"));

// Get all users
router.get("/users", getAllUsers);

// Get dashboard statistics
router.get("/dashboard", getDashboardStats);

// Get individual user
router.get("/users/:user_id", getUserById);

// Block a student or instructor
router.put("/users/:user_id/block", blockUser);

// Unblock a student or instructor
router.put("/users/:user_id/unblock", unblockUser);


module.exports = router;