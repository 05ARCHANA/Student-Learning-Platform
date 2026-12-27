const pool = require("../config/db");

// ==================================
// CREATE EXAM
// ==================================

const createExam = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const {
            course_id,
            exam_title,
            description,
            duration_minutes,
            questions
        } = req.body;

        // Validate required fields
        if (
            !course_id ||
            !exam_title ||
            !duration_minutes ||
            !questions
        ) {
            return res.status(400).json({
                message: "Course ID, exam title, duration and questions are required"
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

        // Validate exam title
        if (
            typeof exam_title !== "string" ||
            !exam_title.trim()
        ) {
            return res.status(400).json({
                message: "Exam title must be valid text"
            });
        }

        // Validate duration
        if (
            !Number.isInteger(duration_minutes) ||
            duration_minutes <= 0
        ) {
            return res.status(400).json({
                message: "Duration must be a positive whole number"
            });
        }

        // Validate questions array
        if (
            !Array.isArray(questions) ||
            questions.length === 0 ||
            questions.length > 100
        ) {
            return res.status(400).json({
                message: "Provide between 1 and 100 questions"
            });
        }

        // Validate question IDs and marks
        const questionIds = [];

        for (let i = 0; i < questions.length; i++) {
            const question = questions[i];

            if (
                !question ||
                !Number.isInteger(question.question_id) ||
                question.question_id <= 0 ||
                !Number.isInteger(question.marks) ||
                question.marks <= 0
            ) {
                return res.status(400).json({
                    message: `Question ${i + 1} must have a valid question ID and positive marks`
                });
            }

            questionIds.push(question.question_id);
        }

        // Prevent duplicate question IDs
        if (new Set(questionIds).size !== questionIds.length) {
            return res.status(400).json({
                message: "Duplicate questions are not allowed"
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

        // Verify all questions belong to the selected course
        const questionCheck = await pool.query(
            `SELECT question_id
             FROM questions
             WHERE course_id = $1
             AND question_id = ANY($2::INTEGER[])`,
            [course_id, questionIds]
        );

        if (questionCheck.rows.length !== questionIds.length) {
            return res.status(400).json({
                message: "One or more questions do not belong to this course"
            });
        }

        // Calculate total marks automatically
        const totalMarks = questions.reduce(
            (total, question) => total + question.marks,
            0
        );

        // Start database transaction
        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        // Create exam as Draft
        const examResult = await client.query(
            `INSERT INTO exams (
                course_id,
                instructor_id,
                exam_title,
                description,
                duration_minutes,
                total_marks,
                status
            )
            VALUES ($1, $2, $3, $4, $5, $6, 'Draft')
            RETURNING *`,
            [
                course_id,
                req.user.user_id,
                exam_title.trim(),
                description || null,
                duration_minutes,
                totalMarks
            ]
        );

        const exam = examResult.rows[0];

        // Add questions to exam
        const addedQuestions = [];

        for (let i = 0; i < questions.length; i++) {
            const question = questions[i];

            const result = await client.query(
                `INSERT INTO exam_questions (
                    exam_id,
                    question_id,
                    marks,
                    question_order
                )
                VALUES ($1, $2, $3, $4)
                RETURNING *`,
                [
                    exam.exam_id,
                    question.question_id,
                    question.marks,
                    i + 1
                ]
            );

            addedQuestions.push(result.rows[0]);
        }

        // Commit transaction
        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(201).json({
            message: "Exam created successfully as Draft",
            exam: exam,
            total_questions: addedQuestions.length,
            questions: addedQuestions
        });

    } catch (error) {

        if (client && transactionStarted) {
            try {
                await client.query("ROLLBACK");
            } catch (rollbackError) {
                console.error("Rollback error:", rollbackError.message);
            }
        }

        console.error("Exam creation error:", error.message);

        return res.status(500).json({
            message: "Server error while creating exam"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


// ==================================
// GET INSTRUCTOR'S EXAMS
// ==================================

const getMyExams = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
                e.exam_id,
                e.course_id,
                c.course_name,
                e.exam_title,
                e.description,
                e.duration_minutes,
                e.total_marks,
                e.status,
                e.created_at,
                COUNT(eq.question_id)::INTEGER AS total_questions
             FROM exams e
             JOIN courses c
             ON e.course_id = c.course_id
             LEFT JOIN exam_questions eq
             ON e.exam_id = eq.exam_id
             WHERE e.instructor_id = $1
             GROUP BY e.exam_id, c.course_name
             ORDER BY e.created_at DESC`,
            [req.user.user_id]
        );

        return res.status(200).json({
            message: "Instructor exams retrieved successfully",
            total_exams: result.rows.length,
            exams: result.rows
        });

    } catch (error) {
        console.error("Exam retrieval error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving exams"
        });
    }
};


// ==================================
// PUBLISH EXAM
// ==================================

const publishExam = async (req, res) => {
    try {
        const { exam_id } = req.params;

        if (
            !Number.isInteger(Number(exam_id)) ||
            Number(exam_id) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid exam ID"
            });
        }

        // Verify exam belongs to instructor
        const exam = await pool.query(
            `SELECT exam_id, status
             FROM exams
             WHERE exam_id = $1
             AND instructor_id = $2`,
            [exam_id, req.user.user_id]
        );

        if (exam.rows.length === 0) {
            return res.status(404).json({
                message: "Exam not found or you do not own this exam"
            });
        }

        // Only Draft exams can be published
        if (exam.rows[0].status !== "Draft") {
            return res.status(400).json({
                message: "Only Draft exams can be published"
            });
        }

        // Verify exam contains questions
        const questionCount = await pool.query(
            `SELECT COUNT(*)::INTEGER AS total_questions
             FROM exam_questions
             WHERE exam_id = $1`,
            [exam_id]
        );

        if (questionCount.rows[0].total_questions === 0) {
            return res.status(400).json({
                message: "Cannot publish an exam without questions"
            });
        }

        // Update exam status
        const result = await pool.query(
            `UPDATE exams
             SET status = 'Published'
             WHERE exam_id = $1
             AND instructor_id = $2
             RETURNING *`,
            [exam_id, req.user.user_id]
        );

        return res.status(200).json({
            message: "Exam published successfully",
            exam: result.rows[0]
        });

    } catch (error) {
        console.error("Exam publishing error:", error.message);

        return res.status(500).json({
            message: "Server error while publishing exam"
        });
    }
};

// ==================================
// DELETE EXAM
// ==================================

const deleteExam = async (req, res) => {
    let client;

    try {
        const { exam_id } = req.params;
        const instructor_id = req.user.user_id;

        client = await pool.connect();
        await client.query("BEGIN");

        // Verify exam ownership and lock the exam
        const exam = await client.query(
            `SELECT exam_id
             FROM exams
             WHERE exam_id = $1
             AND instructor_id = $2
             FOR UPDATE`,
            [exam_id, instructor_id]
        );

        if (exam.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Exam not found or you do not have permission to delete it"
            });
        }

        // Protect student attempts and results
        const attempts = await client.query(
            `SELECT attempt_id
             FROM exam_attempts
             WHERE exam_id = $1
             LIMIT 1`,
            [exam_id]
        );

        if (attempts.rows.length > 0) {
            await client.query("ROLLBACK");

            return res.status(409).json({
                message: "This exam cannot be deleted because students have already attempted it."
            });
        }

        // Delete exam-question associations first
        await client.query(
            `DELETE FROM exam_questions
             WHERE exam_id = $1`,
            [exam_id]
        );

        // Delete exam
        await client.query(
            `DELETE FROM exams
             WHERE exam_id = $1`,
            [exam_id]
        );

        await client.query("COMMIT");

        return res.status(200).json({
            message: "Exam deleted successfully"
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Exam deletion error:", error.message);

        return res.status(500).json({
            message: "Server error while deleting exam"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

// ==================================
// EXPORT FUNCTIONS
// ==================================

// ==================================
// GET AVAILABLE EXAMS FOR STUDENT
// ==================================

const getAvailableExams = async (req, res) => {
    try {
        const student_id = req.user.user_id;

        const result = await pool.query(
            `SELECT
                e.exam_id,
                e.course_id,
                c.course_name,
                e.exam_title,
                e.description,
                e.duration_minutes,
                e.total_marks,
                e.created_at,
                u.full_name AS instructor_name,
                COUNT(eq.question_id)::INTEGER AS total_questions
             FROM exams e
             JOIN courses c
                ON e.course_id = c.course_id
             JOIN enrollments en
                ON en.course_id = e.course_id
             JOIN users u
                ON e.instructor_id = u.user_id
             LEFT JOIN exam_questions eq
                ON e.exam_id = eq.exam_id
             WHERE en.student_id = $1
                AND e.status = 'Published'
             GROUP BY e.exam_id, c.course_name, u.full_name
             ORDER BY e.created_at DESC`,
            [student_id]
        );

        return res.status(200).json({
            message: "Available exams retrieved successfully",
            total_exams: result.rows.length,
            exams: result.rows
        });

    } catch (error) {
        console.error("Available exams error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving available exams"
        });
    }
};
// ==================================
// START EXAM ATTEMPT
// ==================================

const startExam = async (req, res) => {
    let client;

    try {
        const { exam_id } = req.params;
        const student_id = req.user.user_id;

        if (
            !Number.isInteger(Number(exam_id)) ||
            Number(exam_id) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid exam ID"
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");

        // Check whether the exam exists and is published.
        const examResult = await client.query(
            `SELECT exam_id, course_id
             FROM exams
             WHERE exam_id = $1
             AND status = 'Published'
             FOR UPDATE`,
            [exam_id]
        );

        if (examResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Published exam not found"
            });
        }

        const exam = examResult.rows[0];

        // Check student enrollment.
        const enrollmentResult = await client.query(
            `SELECT enrollment_id
             FROM enrollments
             WHERE student_id = $1
             AND course_id = $2`,
            [student_id, exam.course_id]
        );

        if (enrollmentResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(403).json({
                message: "You are not enrolled in this course"
            });
        }

        // Check for an existing active attempt.
        const existingAttempt = await client.query(
            `SELECT
                attempt_id,
                exam_id,
                attempt_number,
                started_at,
                status
             FROM exam_attempts
             WHERE student_id = $1
             AND exam_id = $2
             AND status = 'In Progress'`,
            [student_id, exam_id]
        );

        // Resume the existing attempt instead of creating another.
        if (existingAttempt.rows.length > 0) {
            await client.query("COMMIT");

            return res.status(200).json({
                message: "Existing exam attempt resumed successfully",
                attempt: existingAttempt.rows[0]
            });
        }

        // Calculate the next attempt number.
        const attemptResult = await client.query(
            `SELECT COALESCE(MAX(attempt_number), 0) + 1 AS next_attempt
             FROM exam_attempts
             WHERE student_id = $1
             AND exam_id = $2`,
            [student_id, exam_id]
        );

        const attempt_number = attemptResult.rows[0].next_attempt;

        // Create a new exam attempt.
        const newAttempt = await client.query(
            `INSERT INTO exam_attempts (
                student_id,
                exam_id,
                attempt_number,
                status
            )
            VALUES ($1, $2, $3, 'In Progress')
            RETURNING *`,
            [student_id, exam_id, attempt_number]
        );

        await client.query("COMMIT");

        return res.status(201).json({
            message: "Exam started successfully",
            attempt: newAttempt.rows[0]
        });

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Start exam error:", error.message);

        return res.status(500).json({
            message: "Server error while starting exam"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


// ==================================
// GET QUESTIONS FOR ACTIVE EXAM
// ==================================

const getAttemptQuestions = async (req, res) => {
    try {
        const { attempt_id } = req.params;
        const student_id = req.user.user_id;

        if (
            !Number.isInteger(Number(attempt_id)) ||
            Number(attempt_id) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid attempt ID"
            });
        }

        // Verify that this attempt belongs to the logged-in student.
        const attemptResult = await pool.query(
            `SELECT
    ea.attempt_id,
    ea.exam_id,
    ea.status,
    ea.started_at,
    e.exam_title,
    e.duration_minutes,
    e.total_marks
             FROM exam_attempts ea
             JOIN exams e ON ea.exam_id = e.exam_id
             WHERE ea.attempt_id = $1
             AND ea.student_id = $2`,
            [attempt_id, student_id]
        );

        if (attemptResult.rows.length === 0) {
            return res.status(404).json({
                message: "Exam attempt not found"
            });
        }

        const attempt = attemptResult.rows[0];

        if (attempt.status !== "In Progress") {
            return res.status(400).json({
                message: "This exam attempt is no longer active"
            });
        }

        // Retrieve questions without exposing answers or explanations.
        const questionResult = await pool.query(
            `SELECT
                q.question_id,
                q.topic,
                q.question_text,
                q.option_a,
                q.option_b,
                q.option_c,
                q.option_d,
                eq.marks,
                eq.question_order
             FROM exam_questions eq
             JOIN questions q
                ON eq.question_id = q.question_id
             WHERE eq.exam_id = $1
             ORDER BY eq.question_order ASC`,
            [attempt.exam_id]
        );

        return res.status(200).json({
            message: "Exam questions retrieved successfully",
            exam: {
    attempt_id: attempt.attempt_id,
    exam_id: attempt.exam_id,
    exam_title: attempt.exam_title,
    duration_minutes: attempt.duration_minutes,
    total_marks: attempt.total_marks,
    started_at: attempt.started_at
},
            total_questions: questionResult.rows.length,
            questions: questionResult.rows
        });

    } catch (error) {
        console.error("Get exam questions error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving exam questions"
        });
    }
};


// ==================================
// SUBMIT EXAM AND EVALUATE ANSWERS
// ==================================

const submitExam = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { attempt_id } = req.params;
        const { answers } = req.body;
        const student_id = req.user.user_id;

        // Validate attempt ID
        if (
            !Number.isInteger(Number(attempt_id)) ||
            Number(attempt_id) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid attempt ID"
            });
        }

        // Validate answers array
        if (!Array.isArray(answers)) {
            return res.status(400).json({
                message: "Answers must be provided as an array"
            });
        }

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        // Verify active attempt
        const attemptResult = await client.query(
            `SELECT attempt_id, exam_id, status
             FROM exam_attempts
             WHERE attempt_id = $1
             AND student_id = $2
             FOR UPDATE`,
            [attempt_id, student_id]
        );

        if (attemptResult.rows.length === 0) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(404).json({
                message: "Exam attempt not found"
            });
        }

        const attempt = attemptResult.rows[0];

        if (attempt.status !== "In Progress") {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                message: "This exam attempt has already been submitted"
            });
        }

        // Retrieve correct answers from the database
        const questionResult = await client.query(
            `SELECT
                q.question_id,
                q.correct_answer,
                eq.marks
             FROM exam_questions eq
             JOIN questions q
                ON eq.question_id = q.question_id
             WHERE eq.exam_id = $1
             ORDER BY eq.question_order ASC`,
            [attempt.exam_id]
        );

        const examQuestions = questionResult.rows;

        if (examQuestions.length === 0) {
            throw new Error("No questions found for this exam");
        }

        // Validate submitted answers
        if (answers.length !== examQuestions.length) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                message: "Submit an answer entry for every exam question"
            });
        }

        const submittedIds = [];

        for (const answer of answers) {
            if (
                !answer ||
                !Number.isInteger(answer.question_id) ||
                !["A", "B", "C", "D", null].includes(
                    answer.selected_answer
                )
            ) {
                await client.query("ROLLBACK");
                transactionStarted = false;

                return res.status(400).json({
                    message: "Invalid question ID or selected answer"
                });
            }

            submittedIds.push(answer.question_id);
        }

        if (new Set(submittedIds).size !== submittedIds.length) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                message: "Duplicate question answers are not allowed"
            });
        }

        const examQuestionIds = examQuestions
            .map(question => question.question_id)
            .sort((a, b) => a - b);

        const submittedQuestionIds = [...submittedIds]
            .sort((a, b) => a - b);

        if (
            JSON.stringify(examQuestionIds) !==
            JSON.stringify(submittedQuestionIds)
        ) {
            await client.query("ROLLBACK");
            transactionStarted = false;

            return res.status(400).json({
                message: "Submitted questions do not match this exam"
            });
        };
                // Evaluate answers
        let correctAnswers = 0;
        let incorrectAnswers = 0;
        let marksObtained = 0;
        let totalMarks = 0;

        const evaluation = [];

        for (const question of examQuestions) {

            const submittedAnswer = answers.find(
                answer =>
                    answer.question_id === question.question_id
            );

            const selectedAnswer = submittedAnswer.selected_answer;

            const isCorrect =
                selectedAnswer !== null &&
                selectedAnswer === question.correct_answer;

            const marks = isCorrect ? question.marks : 0;

            totalMarks += question.marks;

            if (isCorrect) {
                correctAnswers++;
                marksObtained += marks;
            } else {
                incorrectAnswers++;
            }

            await client.query(
                `INSERT INTO student_answers (
                    attempt_id,
                    student_id,
                    exam_id,
                    question_id,
                    selected_answer,
                    is_correct,
                    marks_obtained
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [
                    attempt_id,
                    student_id,
                    attempt.exam_id,
                    question.question_id,
                    selectedAnswer,
                    isCorrect,
                    marks
                ]
            );

            evaluation.push({
                question_id: question.question_id,
                selected_answer: selectedAnswer,
                is_correct: isCorrect,
                marks_obtained: marks
            });
        }

        // Calculate percentage
        const percentage = totalMarks > 0
            ? Number(((marksObtained / totalMarks) * 100).toFixed(2))
            : 0;

        // Save result
        const result = await client.query(
            `INSERT INTO results (
                attempt_id,
                student_id,
                exam_id,
                total_questions,
                correct_answers,
                incorrect_answers,
                marks_obtained,
                total_marks,
                percentage
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
            RETURNING *`,
            [
                attempt_id,
                student_id,
                attempt.exam_id,
                examQuestions.length,
                correctAnswers,
                incorrectAnswers,
                marksObtained,
                totalMarks,
                percentage
            ]
        );

        // Update attempt status
        await client.query(
            `UPDATE exam_attempts
             SET status = 'Evaluated',
                 submitted_at = CURRENT_TIMESTAMP
             WHERE attempt_id = $1`,
            [attempt_id]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(200).json({
            message: "Exam submitted and evaluated successfully",
            evaluation: {
                total_questions: examQuestions.length,
                correct_answers: correctAnswers,
                incorrect_answers: incorrectAnswers,
                marks_obtained: marksObtained,
                total_marks: totalMarks,
                percentage: percentage
            },
            result: result.rows[0],
            answers: evaluation
        });

    } catch (error) {

        if (client && transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Exam submission error:", error.message);

        return res.status(500).json({
            message: "Server error while submitting exam"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};


// ==================================
// GET STUDENT EXAM RESULT
// ==================================

const getMyResult = async (req, res) => {
    try {
        const { attempt_id } = req.params;
        const student_id = req.user.user_id;

        if (
            !Number.isInteger(Number(attempt_id)) ||
            Number(attempt_id) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid attempt ID"
            });
        }

        const result = await pool.query(
            `SELECT
                r.result_id,
                r.student_id,
                r.exam_id,
                e.exam_title,
                r.total_questions,
                r.correct_answers,
                r.incorrect_answers,
                r.marks_obtained,
                r.total_marks,
                r.percentage,
                r.completed_at,
                r.attempt_id
             FROM results r
             JOIN exams e ON r.exam_id = e.exam_id
             WHERE r.attempt_id = $1
             AND r.student_id = $2`,
            [attempt_id, student_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Exam result not found"
            });
        }

        return res.status(200).json({
            message: "Exam result retrieved successfully",
            result: result.rows[0]
        });

    } catch (error) {
        console.error("Result retrieval error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving exam result"
        });
    }
};


// ==================================
// GET TOPIC-WISE PERFORMANCE ANALYTICS
// ==================================

const getTopicAnalytics = async (req, res) => {
    try {
        const { attempt_id } = req.params;
        const student_id = req.user.user_id;

        // Validate attempt ID
        if (
            !Number.isInteger(Number(attempt_id)) ||
            Number(attempt_id) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid attempt ID"
            });
        }

        // Check whether the attempt belongs to this student
        const attempt = await pool.query(
            `SELECT attempt_id, status
             FROM exam_attempts
             WHERE attempt_id = $1
             AND student_id = $2`,
            [attempt_id, student_id]
        );

        if (attempt.rows.length === 0) {
            return res.status(404).json({
                message: "Exam attempt not found"
            });
        }

        if (attempt.rows[0].status !== "Evaluated") {
            return res.status(400).json({
                message: "Analytics are available after exam evaluation"
            });
        }

        // Calculate performance for each topic
        const result = await pool.query(
            `SELECT
                q.topic,
                COUNT(sa.answer_id)::INTEGER AS total_questions,
                COUNT(*) FILTER (
                    WHERE sa.is_correct = TRUE
                )::INTEGER AS correct_answers,
                COUNT(*) FILTER (
                    WHERE sa.is_correct = FALSE
                )::INTEGER AS incorrect_answers,
                SUM(sa.marks_obtained)::NUMERIC AS marks_obtained,
                SUM(eq.marks)::NUMERIC AS total_marks,
                ROUND(
                    (
                        SUM(sa.marks_obtained)::NUMERIC /
                        NULLIF(SUM(eq.marks), 0)
                    ) * 100,
                    2
                ) AS percentage
             FROM student_answers sa
             JOIN questions q
                ON sa.question_id = q.question_id
             JOIN exam_questions eq
                ON eq.question_id = q.question_id
                AND eq.exam_id = sa.exam_id
             WHERE sa.attempt_id = $1
             AND sa.student_id = $2
             GROUP BY q.topic
             ORDER BY percentage ASC`,
            [attempt_id, student_id]
        );

        return res.status(200).json({
            message: "Topic-wise analytics retrieved successfully",
            total_topics: result.rows.length,
            analytics: result.rows
        });

    } catch (error) {
        console.error("Topic analytics error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving topic analytics"
        });
    }
};

// ==================================
// GET ALL RESULTS FOR LOGGED-IN STUDENT
// ==================================

const getAllMyResults = async (req, res) => {
    try {
        const student_id = req.user.user_id;

        // Retrieve all completed exam results
        const results = await pool.query(
            `SELECT
                r.result_id,
                r.attempt_id,
                r.exam_id,
                e.exam_title,
                r.total_questions,
                r.correct_answers,
                r.incorrect_answers,
                r.marks_obtained,
                r.total_marks,
                r.percentage,
                r.completed_at
             FROM results r
             JOIN exams e
                ON r.exam_id = e.exam_id
             WHERE r.student_id = $1
             ORDER BY r.completed_at DESC`,
            [student_id]
        );

        // Calculate overall performance
        const summary = await pool.query(
            `SELECT
                COUNT(*)::INTEGER AS completed_exams,
                COALESCE(
                    ROUND(AVG(percentage), 2),
                    0
                ) AS average_score
             FROM results
             WHERE student_id = $1`,
            [student_id]
        );

        return res.status(200).json({
            message: "Student results retrieved successfully",

            summary: summary.rows[0],

            total_results: results.rows.length,

            results: results.rows
        });

    } catch (error) {
        console.error("Student results error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving student results"
        });
    }
};

// ==================================
// GET INSTRUCTOR COURSE PERFORMANCE
// ==================================

const getCoursePerformance = async (req, res) => {
    try {
        const { course_id } = req.params;
        const instructor_id = req.user.user_id;

        if (
            !Number.isInteger(Number(course_id)) ||
            Number(course_id) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid course ID"
            });
        }

        // Verify course ownership
        const course = await pool.query(
            `SELECT course_id, course_name
             FROM courses
             WHERE course_id = $1
             AND instructor_id = $2`,
            [course_id, instructor_id]
        );

        if (course.rows.length === 0) {
            return res.status(404).json({
                message: "Course not found or you do not own this course"
            });
        }

        // Get exam-wise performance
        const examSummary = await pool.query(
            `SELECT
                e.exam_id,
                e.exam_title,
                e.total_marks,
                COUNT(DISTINCT r.student_id)::INTEGER AS total_students,
                COUNT(r.result_id)::INTEGER AS total_attempts,
                COALESCE(ROUND(AVG(r.percentage), 2), 0) AS average_score
             FROM exams e
             LEFT JOIN results r
                ON e.exam_id = r.exam_id
             WHERE e.course_id = $1
             GROUP BY e.exam_id
             ORDER BY e.created_at DESC`,
            [course_id]
        );

        // Get individual student performance
        const studentResults = await pool.query(
            `SELECT
                r.result_id,
                r.attempt_id,
                r.exam_id,
                e.exam_title,
                u.user_id AS student_id,
                u.full_name AS student_name,
                u.email AS student_email,
                r.total_questions,
                r.correct_answers,
                r.incorrect_answers,
                r.marks_obtained,
                r.total_marks,
                r.percentage,
                r.completed_at
             FROM results r
             JOIN exams e
                ON r.exam_id = e.exam_id
             JOIN users u
                ON r.student_id = u.user_id
             WHERE e.course_id = $1
             ORDER BY r.completed_at DESC`,
            [course_id]
        );

        return res.status(200).json({
            message: "Course performance retrieved successfully",
            course: course.rows[0],
            exam_summary: examSummary.rows,
            total_student_results: studentResults.rows.length,
            student_results: studentResults.rows
        });

    } catch (error) {
        console.error("Course performance error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving course performance"
        });
    }
};

module.exports = {
    createExam,
    getMyExams,
    publishExam,
    getAvailableExams,
    startExam,
    getAttemptQuestions,
    submitExam,
    getMyResult,
    getTopicAnalytics,
    getAllMyResults,
    getCoursePerformance,
    deleteExam
};