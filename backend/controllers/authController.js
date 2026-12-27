const pool = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ==================================
// STUDENT REGISTRATION
// ==================================

const registerUser = async (req, res) => {
    try {
        const { full_name, email, password } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (
            typeof full_name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !full_name.trim() ||
            !email.trim() ||
            password.length < 6
        ) {
            return res.status(400).json({
                message: "Enter valid details. Password must contain at least 6 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await pool.query(
            "SELECT user_id FROM users WHERE email = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO users (full_name, email, password, role)
             VALUES ($1, $2, $3, 'student')
             RETURNING user_id, full_name, email, role`,
            [
                full_name.trim(),
                normalizedEmail,
                hashedPassword
            ]
        );

        return res.status(201).json({
            message: "Student registered successfully",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        return res.status(500).json({
            message: "Server error during registration"
        });
    }
};


// ==================================
// ADMIN CREATES INSTRUCTOR
// ==================================

const createInstructor = async (req, res) => {
    try {
        const { full_name, email, password } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (
            typeof full_name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !full_name.trim() ||
            !email.trim() ||
            password.length < 6
        ) {
            return res.status(400).json({
                message: "Enter valid details. Password must contain at least 6 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await pool.query(
            "SELECT user_id FROM users WHERE email = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO users (full_name, email, password, role)
             VALUES ($1, $2, $3, 'instructor')
             RETURNING user_id, full_name, email, role`,
            [
                full_name.trim(),
                normalizedEmail,
                hashedPassword
            ]
        );

        return res.status(201).json({
            message: "Instructor created successfully",
            instructor: result.rows[0]
        });

    } catch (error) {
        console.error("Instructor creation error:", error.message);

        return res.status(500).json({
            message: "Server error creating instructor"
        });
    }
};


// ==================================
// USER LOGIN
// ==================================

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

       const result = await pool.query(
    `SELECT user_id, full_name, email, password, role, account_status
     FROM users
     WHERE email = $1`,
    [normalizedEmail]
);

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const user = result.rows[0];

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        if (user.account_status === "blocked") {
    return res.status(403).json({
        message: "Your account has been blocked. Please contact the administrator."
    });
}

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                message: "Server authentication configuration error"
            });
        }

        const token = jwt.sign(
            {
                user_id: user.user_id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

        return res.status(200).json({
            message: "Login successful",
            token: token,
            user: {
                user_id: user.user_id,
                full_name: user.full_name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            message: "Server error during login"
        });
    }
};


// ==================================
// EXPORT FUNCTIONS
// ==================================

module.exports = {
    registerUser,
    createInstructor,
    loginUser
};