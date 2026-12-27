const pool = require("../config/db");

// ==================================
// GET ALL USERS
// ==================================

const getAllUsers = async (req, res) => {
    try {
        const result = await pool.query(
           `SELECT user_id, full_name, email, role, account_status
 FROM users
 ORDER BY user_id DESC`
        );

        const summary = await pool.query(
            `SELECT
                COUNT(*)::INTEGER AS total_users,
                COUNT(*) FILTER (WHERE role = 'student')::INTEGER AS total_students,
                COUNT(*) FILTER (WHERE role = 'instructor')::INTEGER AS total_instructors,
                COUNT(*) FILTER (WHERE role = 'admin')::INTEGER AS total_admins
             FROM users`
        );

        return res.status(200).json({
            message: "Users retrieved successfully",
            summary: summary.rows[0],
            total_users: result.rows.length,
            users: result.rows
        });

    } catch (error) {
        console.error("Get all users error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving users"
        });
    }
};

// ==================================
// ADMIN DASHBOARD STATISTICS
// ==================================

const getDashboardStats = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*) FROM users)::INTEGER AS total_users,

                (SELECT COUNT(*) FROM users
                 WHERE role = 'student')::INTEGER AS total_students,

                (SELECT COUNT(*) FROM users
                 WHERE role = 'instructor')::INTEGER AS total_instructors,

                (SELECT COUNT(*) FROM courses)::INTEGER AS total_courses,

                (SELECT COUNT(*) FROM enrollments)::INTEGER AS total_enrollments,

                (SELECT COUNT(*) FROM exams)::INTEGER AS total_exams,

                (SELECT COUNT(*) FROM exam_attempts)::INTEGER AS total_exam_attempts
        `);

        return res.status(200).json({
            message: "Admin dashboard statistics retrieved successfully",
            statistics: result.rows[0]
        });

    } catch (error) {
        console.error("Admin dashboard error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving dashboard statistics"
        });
    }
};

// ==================================
// GET USER BY ID
// ==================================

const getUserById = async (req, res) => {
    try {
        const { user_id } = req.params;

        if (!Number.isInteger(Number(user_id)) || Number(user_id) <= 0) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

      const result = await pool.query(
    `SELECT user_id, full_name, email, role, account_status
     FROM users
     WHERE user_id = $1`,
    [user_id]
);
        

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        return res.status(200).json({
            message: "User details retrieved successfully",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Get user error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving user"
        });
    }
};

// ==================================
// BLOCK USER
// ==================================

const blockUser = async (req, res) => {
    try {
        const userId = Number(req.params.user_id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const result = await pool.query(
            `UPDATE users
             SET account_status = 'blocked'
             WHERE user_id = $1
             AND role IN ('student', 'instructor')
             RETURNING user_id, full_name, email, role, account_status`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Student or instructor not found"
            });
        }

        return res.status(200).json({
            message: "User blocked successfully",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Block user error:", error.message);

        return res.status(500).json({
            message: "Server error while blocking user"
        });
    }
};


// ==================================
// UNBLOCK USER
// ==================================

const unblockUser = async (req, res) => {
    try {
        const userId = Number(req.params.user_id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                message: "Invalid user ID"
            });
        }

        const result = await pool.query(
            `UPDATE users
             SET account_status = 'active'
             WHERE user_id = $1
             AND role IN ('student', 'instructor')
             RETURNING user_id, full_name, email, role, account_status`,
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Student or instructor not found"
            });
        }

        return res.status(200).json({
            message: "User unblocked successfully",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Unblock user error:", error.message);

        return res.status(500).json({
            message: "Server error while unblocking user"
        });
    }
};


// ==================================
// EXPORT FUNCTIONS
// ==================================

module.exports = {
    getAllUsers,
    getDashboardStats,
    getUserById,
    blockUser,
    unblockUser
};