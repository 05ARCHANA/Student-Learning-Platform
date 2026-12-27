const pool = require("../config/db");
const path = require("path");
const extractDocumentText = require("../utils/documentExtractor");
const { generateMCQs } = require("../services/geminiService");

// ==================================
// GENERATE AI QUESTIONS
// ==================================

const generateAIQuestions = async (req, res) => {
    try {
        const {
            course_id,
            material_id,
            topic,
            difficulty,
            numberOfQuestions
        } = req.body;

        // Validate required fields
        if (!course_id || !material_id || !difficulty || !numberOfQuestions) {
            return res.status(400).json({
                message: "Course, material, difficulty and question count are required"
            });
        }

        if (
            !Number.isInteger(Number(course_id)) ||
            !Number.isInteger(Number(material_id)) ||
            Number(course_id) <= 0 ||
            Number(material_id) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid course or material ID"
            });
        }

        if (
            !Number.isInteger(Number(numberOfQuestions)) ||
            numberOfQuestions < 1 ||
            numberOfQuestions > 20
        ) {
            return res.status(400).json({
                message: "Question count must be between 1 and 20"
            });
        }

        if (!["Easy", "Medium", "Hard"].includes(difficulty)) {
            return res.status(400).json({
                message: "Invalid difficulty"
            });
        }

        // Verify instructor owns the course and material
        const materialResult = await pool.query(
            `SELECT lm.material_id, lm.file_path, lm.file_type
             FROM learning_materials lm
             JOIN courses c ON lm.course_id = c.course_id
             WHERE lm.material_id = $1
             AND lm.course_id = $2
             AND c.instructor_id = $3`,
            [material_id, course_id, req.user.user_id]
        );

        if (materialResult.rows.length === 0) {
            return res.status(404).json({
                message: "Material not found or you do not own this course"
            });
        }

        const material = materialResult.rows[0];

        // Check supported file formats
        const allowedFormats = [".pdf", ".docx", ".pptx"];

        if (!allowedFormats.includes(material.file_type)) {
            return res.status(400).json({
                message: "AI generation supports PDF, DOCX and PPTX only"
            });
        }

        // Locate uploaded document
        const filePath = path.join(
            __dirname,
            "../uploads",
            path.basename(material.file_path)
        );

        // Extract document text
        const documentText = await extractDocumentText(filePath);

        if (!documentText || documentText.trim().length < 100) {
            return res.status(400).json({
                message: "Not enough readable text in this document"
            });
        }

        // Generate questions using Gemini
        const questions = await generateMCQs({
            documentText,
            topic: topic || "",
            difficulty,
            numberOfQuestions: Number(numberOfQuestions)
        });

        return res.status(200).json({
            message: "AI questions generated successfully",
            total_questions: questions.length,
            course_id: Number(course_id),
            material_id: Number(material_id),
            topic: topic || "All topics",
            difficulty,
            questions
        });

    } catch (error) {
        console.error("AI question generation error:", error);

        return res.status(500).json({
            message: "Unable to generate questions. Please check the document and try again."
        });
    }
};


// ==================================
// SAVE INSTRUCTOR-APPROVED QUESTIONS
// ==================================

const saveApprovedQuestions = async (req, res) => {
    const client = await pool.connect();

    try {
        const {
            course_id,
            topic,
            questions
        } = req.body;

        // Validate required fields
        if (!course_id || !topic || !questions) {
            return res.status(400).json({
                message: "Course ID, topic and questions are required"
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

        // Validate topic
        if (typeof topic !== "string" || !topic.trim()) {
            return res.status(400).json({
                message: "Topic must be valid text"
            });
        }

        // Validate questions array
        if (
            !Array.isArray(questions) ||
            questions.length < 1 ||
            questions.length > 20
        ) {
            return res.status(400).json({
                message: "Provide between 1 and 20 approved questions"
            });
        }

        // Verify instructor owns the course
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

        const allowedDifficulties = ["Easy", "Medium", "Hard"];

        // Validate every question before saving
        for (let i = 0; i < questions.length; i++) {
            const question = questions[i];

            if (!question || typeof question !== "object" || Array.isArray(question)) {
                return res.status(400).json({
                    message: `Question ${i + 1} has an invalid format`
                });
            }

            const requiredFields = [
                "question_text",
                "option_a",
                "option_b",
                "option_c",
                "option_d",
                "correct_answer",
                "difficulty"
            ];

            for (const field of requiredFields) {
                if (
                    typeof question[field] !== "string" ||
                    !question[field].trim()
                ) {
                    return res.status(400).json({
                        message: `Question ${i + 1}: ${field} is required`
                    });
                }
            }

            const answer = question.correct_answer.toUpperCase();

            if (!["A", "B", "C", "D"].includes(answer)) {
                return res.status(400).json({
                    message: `Question ${i + 1} has an invalid correct answer`
                });
            }

            if (!allowedDifficulties.includes(question.difficulty)) {
                return res.status(400).json({
                    message: `Question ${i + 1} has an invalid difficulty`
                });
            }

            if (
                question.explanation !== undefined &&
                question.explanation !== null &&
                typeof question.explanation !== "string"
            ) {
                return res.status(400).json({
                    message: `Question ${i + 1} has an invalid explanation`
                });
            }
        }

        // Start database transaction
        await client.query("BEGIN");

        const savedQuestions = [];

        // Save approved questions
        for (const question of questions) {
            const result = await client.query(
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
                    question.question_text.trim(),
                    question.option_a.trim(),
                    question.option_b.trim(),
                    question.option_c.trim(),
                    question.option_d.trim(),
                    question.correct_answer.toUpperCase(),
                    question.explanation || null,
                    question.difficulty
                ]
            );

            savedQuestions.push(result.rows[0]);
        }

        // Commit transaction
        await client.query("COMMIT");

        return res.status(201).json({
            message: "Approved questions saved successfully",
            total_questions_saved: savedQuestions.length,
            questions: savedQuestions
        });

    } catch (error) {
        await client.query("ROLLBACK");

        console.error("Saving approved questions error:", error.message);

        return res.status(500).json({
            message: "Server error while saving approved questions"
        });

    } finally {
        client.release();
    }
};


// ==================================
// EXPORT FUNCTIONS
// ==================================

module.exports = {
    generateAIQuestions,
    saveApprovedQuestions
};