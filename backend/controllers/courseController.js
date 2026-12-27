const pool = require("../config/db");

// ==================================
// CREATE COURSE
// ==================================

const createCourse = async (req, res) => {
    try {
        const { course_name, description } = req.body;

        if (!course_name || !course_name.trim()) {
            return res.status(400).json({
                message: "Course name is required"
            });
        }

        const result = await pool.query(
            `INSERT INTO courses
             (course_name, description, instructor_id)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [
                course_name.trim(),
                description || null,
                req.user.user_id
            ]
        );

        return res.status(201).json({
            message: "Course created successfully",
            course: result.rows[0]
        });

    } catch (error) {
        console.error("Course creation error:", error.message);

        return res.status(500).json({
            message: "Server error while creating course"
        });
    }
};


// ==================================
// GET ALL COURSES
// ==================================

const getAllCourses = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                c.course_id,
                c.course_name,
                c.description,
                c.instructor_id,
                u.full_name AS instructor_name,
                c.created_at
            FROM courses c
            LEFT JOIN users u
            ON c.instructor_id = u.user_id
            WHERE c.is_archived = FALSE
            ORDER BY c.created_at DESC`
        );

        return res.status(200).json({
            message: "Courses retrieved successfully",
            total_courses: result.rows.length,
            courses: result.rows
        });

    } catch (error) {
        console.error("Course retrieval error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving courses"
        });
    }
};

// ==================================
// GET INSTRUCTOR'S OWN COURSES
// ==================================


const getInstructorCourses = async (req, res) => {
    try {
        const instructorId = req.user.user_id;

        const result = await pool.query(
            `SELECT
                course_id,
                course_name,
                description,
                instructor_id,
                created_at
             FROM courses
             WHERE instructor_id = $1
             AND is_archived = FALSE
             ORDER BY created_at DESC`,
            [instructorId]
        );

        return res.status(200).json({
            message: "Your courses retrieved successfully",
            total_courses: result.rows.length,
            courses: result.rows
        });

    } catch (error) {
        console.error("Instructor courses error:", error);
        return res.status(500).json({
            message: "Server error while retrieving your courses"
        });
    }
};

// ==================================
// UPDATE COURSE
// ==================================

const updateCourse = async (req, res) => {
    try {
        const { course_id } = req.params;
        const { course_name, description } = req.body;

        if (course_name === undefined && description === undefined) {
            return res.status(400).json({
                message: "Provide course name or description to update"
            });
        }

        if (course_name !== undefined &&
            (typeof course_name !== "string" || !course_name.trim())) {
            return res.status(400).json({
                message: "Course name cannot be empty"
            });
        }

        if (description !== undefined &&
            description !== null &&
            typeof description !== "string") {
            return res.status(400).json({
                message: "Description must be text"
            });
        }

        const existingCourse = await pool.query(
            `SELECT course_id FROM courses
             WHERE course_id = $1 AND instructor_id = $2`,
            [course_id, req.user.user_id]
        );

        if (existingCourse.rows.length === 0) {
            return res.status(404).json({
                message: "Course not found or you do not have permission to update it"
            });
        }

        const result = await pool.query(
            `UPDATE courses
             SET course_name = COALESCE($1, course_name),
                 description = CASE
                     WHEN $2 THEN $3
                     ELSE description
                 END
             WHERE course_id = $4
             RETURNING *`,
            [
                course_name === undefined ? null : course_name.trim(),
                description !== undefined,
                description === undefined ? null : description,
                course_id
            ]
        );

        return res.status(200).json({
            message: "Course updated successfully",
            course: result.rows[0]
        });

    } catch (error) {
        console.error("Course update error:", error.message);

        return res.status(500).json({
            message: "Server error while updating course"
        });
    }
};


// ==================================
// DELETE COURSE
// ==================================

const deleteCourse = async (req, res) => {
    try {
        const { course_id } = req.params;

        let query;
        let values;

        if (req.user.role === "admin") {
            query = `
                UPDATE courses
                SET is_archived = TRUE
                WHERE course_id = $1
                AND is_archived = FALSE
                RETURNING *
            `;
            values = [course_id];

        } else {
            query = `
                DELETE FROM courses
                WHERE course_id = $1
                AND instructor_id = $2
                RETURNING *
            `;
            values = [course_id, req.user.user_id];
        }

        const result = await pool.query(query, values);

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Course not found or already archived."
            });
        }

        return res.status(200).json({
            message: req.user.role === "admin"
                ? "Course archived successfully."
                : "Course deleted successfully.",
            course: result.rows[0]
        });

    } catch (error) {
        console.error("Course deletion error:", error.message);

        if (error.code === "23503") {
            return res.status(409).json({
                message: "Cannot delete this course because related records exist."
            });
        }

        return res.status(500).json({
            message: "Server error while processing course."
        });
    }
};
// ==================================
// EXPORT FUNCTIONS
// ==================================

module.exports = {
    createCourse,
    getAllCourses,
    getInstructorCourses,
    updateCourse,
    deleteCourse
};