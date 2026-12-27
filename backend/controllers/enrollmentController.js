const pool = require("../config/db");

// ==================================
// ENROLL STUDENT IN A COURSE
// ==================================

const enrollStudent = async (req, res) => {
    try {
        const { course_id } = req.body;
        const student_id = req.user.user_id;

        if (
            !course_id ||
            !Number.isInteger(Number(course_id)) ||
            Number(course_id) <= 0
        ) {
            return res.status(400).json({
                message: "A valid course ID is required"
            });
        }

        // Check whether course exists
        const course = await pool.query(
            "SELECT course_id FROM courses WHERE course_id = $1",
            [course_id]
        );

        if (course.rows.length === 0) {
            return res.status(404).json({
                message: "Course not found"
            });
        }

        // Check existing enrollment
        const existingEnrollment = await pool.query(
            `SELECT enrollment_id
             FROM enrollments
             WHERE student_id = $1 AND course_id = $2`,
            [student_id, course_id]
        );

        if (existingEnrollment.rows.length > 0) {
            return res.status(409).json({
                message: "You are already enrolled in this course"
            });
        }

        // Create enrollment
        const result = await pool.query(
            `INSERT INTO enrollments (student_id, course_id)
             VALUES ($1, $2)
             RETURNING *`,
            [student_id, course_id]
        );

        return res.status(201).json({
            message: "Course enrollment successful",
            enrollment: result.rows[0]
        });

    } catch (error) {
        console.error("Enrollment error:", error.message);

        return res.status(500).json({
            message: "Server error during enrollment"
        });
    }
};


// ==================================
// GET STUDENT ENROLLED COURSES
// ==================================

const getMyEnrollments = async (req, res) => {
    try {
        const student_id = req.user.user_id;

        const result = await pool.query(
            `SELECT
                e.enrollment_id,
                e.course_id,
                c.course_name,
                c.description,
                u.full_name AS instructor_name,
                e.enrolled_at
             FROM enrollments e
             JOIN courses c
             ON e.course_id = c.course_id
             LEFT JOIN users u
             ON c.instructor_id = u.user_id
             WHERE e.student_id = $1
             ORDER BY e.enrolled_at DESC`,
            [student_id]
        );

        return res.status(200).json({
            message: "Enrolled courses retrieved successfully",
            total_enrollments: result.rows.length,
            enrollments: result.rows
        });

    } catch (error) {
        console.error("Enrollment retrieval error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving enrollments"
        });
    }
};


// ==================================
// GET STUDENTS ENROLLED IN INSTRUCTOR'S COURSE
// ==================================

const getCourseStudents = async (req, res) => {
    try {
        const { course_id } = req.params;
        const instructor_id = req.user.user_id;

        if (
            !Number.isInteger(Number(course_id)) ||
            Number(course_id) <= 0
        ) {
            return res.status(400).json({
                message: "A valid course ID is required"
            });
        }

        // Verify course belongs to this instructor
        const course = await pool.query(
            `SELECT course_id, course_name
             FROM courses
             WHERE course_id = $1
             AND instructor_id = $2`,
            [course_id, instructor_id]
        );

        if (course.rows.length === 0) {
            return res.status(404).json({
                message: "Course not found or you do not have permission"
            });
        }

        // Retrieve enrolled students
        const result = await pool.query(
            `SELECT
                u.user_id AS student_id,
                u.full_name AS student_name,
                u.email AS student_email,
                e.enrollment_id,
                e.enrolled_at
             FROM enrollments e
             JOIN users u
             ON e.student_id = u.user_id
             WHERE e.course_id = $1
             ORDER BY e.enrolled_at DESC`,
            [course_id]
        );

        return res.status(200).json({
            message: "Enrolled students retrieved successfully",
            course: course.rows[0],
            total_students: result.rows.length,
            students: result.rows
        });

    } catch (error) {
        console.error("Course students error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving enrolled students"
        });
    }
};


// ==================================
// EXPORT FUNCTIONS
// ==================================

module.exports = {
    enrollStudent,
    getMyEnrollments,
    getCourseStudents
};