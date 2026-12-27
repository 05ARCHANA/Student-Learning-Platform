const pool = require("../config/db");

// ==================================
// CREATE QUESTION
// ==================================

const createQuestion = async (req, res) => {
    try {
        const {
            course_id,
            topic,
            question_text,
            option_a,
            option_b,
            option_c,
            option_d,
            correct_answer,
            explanation,
            difficulty
        } = req.body;

        // Validate required fields
        if (
            !course_id ||
            !topic ||
            !question_text ||
            !option_a ||
            !option_b ||
            !option_c ||
            !option_d ||
            !correct_answer ||
            !difficulty
        ) {
            return res.status(400).json({
                message: "All required fields must be provided"
            });
        }

        // Validate course ID
        if (
            !Number.isInteger(Number(course_id)) ||
            Number(course_id) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid course ID"
            });
        }

        // Validate correct answer
        const answer = correct_answer.toUpperCase();

        if (!["A", "B", "C", "D"].includes(answer)) {
            return res.status(400).json({
                message: "Correct answer must be A, B, C or D"
            });
        }

        // Validate difficulty
        const allowedDifficulties = ["Easy", "Medium", "Hard"];

        if (!allowedDifficulties.includes(difficulty)) {
            return res.status(400).json({
                message: "Difficulty must be Easy, Medium or Hard"
            });
        }

        // Check whether the instructor owns this course
        const course = await pool.query(
            `SELECT course_id
             FROM courses
             WHERE course_id = $1
             AND instructor_id = $2`,
            [course_id, req.user.user_id]
        );

        if (course.rows.length === 0) {
            return res.status(404).json({
                message: "Course not found or you do not own this course"
            });
        }

        // Insert question into database
        const result = await pool.query(
            `INSERT INTO questions (
                course_id,
                instructor_id,
                topic,
                question_text,
                option_a,
                option_b,
                option_c,
                option_d,
                correct_answer,
                explanation,
                difficulty
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            RETURNING *`,
            [
                course_id,
                req.user.user_id,
                topic.trim(),
                question_text.trim(),
                option_a.trim(),
                option_b.trim(),
                option_c.trim(),
                option_d.trim(),
                answer,
                explanation || null,
                difficulty
            ]
        );

        return res.status(201).json({
            message: "Question created successfully",
            question: result.rows[0]
        });

    } catch (error) {
        console.error("Question creation error:", error.message);

        return res.status(500).json({
            message: "Server error while creating question"
        });
    }
};


// ==================================
// GET INSTRUCTOR'S QUESTIONS
// ==================================

const getMyQuestions = async (req, res) => {
    try {
        const result = await pool.query(
           `SELECT
    q.question_id,
    q.course_id,
    q.topic,
    q.question_text,
    q.option_a,
    q.option_b,
    q.option_c,
    q.option_d,
    q.correct_answer,
    q.explanation,
    q.difficulty,
    q.created_at
 FROM questions q
 WHERE q.instructor_id = $1
 AND NOT EXISTS (
     SELECT 1
     FROM exam_questions eq
     WHERE eq.question_id = q.question_id
 )
   ORDER BY q.created_at DESC`,
            [req.user.user_id]
          );

        return res.status(200).json({
            message: "Questions retrieved successfully",
            total_questions: result.rows.length,
            questions: result.rows
        });

    } catch (error) {
        console.error("Question retrieval error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving questions"
        });
    }
};


// ==================================
// EXPORT FUNCTIONS
// ==================================

module.exports = {
    createQuestion,
    getMyQuestions
};