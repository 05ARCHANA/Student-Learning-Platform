const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const verifyToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Access denied. No token provided."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        // Check whether the account is still active
        const result = await pool.query(
            `SELECT user_id, role, account_status
             FROM users
             WHERE user_id = $1`,
            [decoded.user_id]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "User account not found."
            });
        }

        const user = result.rows[0];

        if (user.account_status === "blocked") {
            return res.status(403).json({
                message: "Your account has been blocked. Contact the administrator."
            });
        }

        req.user = {
            user_id: user.user_id,
            role: user.role
        };

        next();

    } catch (error) {
        console.error("Authentication error:", error.message);

        return res.status(401).json({
            message: "Invalid or expired token"
        });
    }
};

module.exports = verifyToken;