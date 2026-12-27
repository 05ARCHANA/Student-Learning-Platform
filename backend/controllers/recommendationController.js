const pool = require("../config/db");

// ==================================
// GENERATE PERSONALIZED RECOMMENDATIONS
// ==================================

const generateRecommendations = async (req, res) => {
    try {
        const student_id = req.user.user_id;

        // Get topic-wise performance across evaluated attempts
        const performance = await pool.query(
            `SELECT
                e.course_id,
                q.topic,
                COUNT(sa.answer_id)::INTEGER AS total_questions,
                COUNT(*) FILTER (
                    WHERE sa.is_correct = TRUE
                )::INTEGER AS correct_answers,
                ROUND(
                    (
                        SUM(sa.marks_obtained)::NUMERIC /
                        NULLIF(SUM(eq.marks), 0)
                    ) * 100,
                    2
                ) AS performance_score
             FROM student_answers sa
             JOIN questions q
                ON sa.question_id = q.question_id
             JOIN exams e
                ON sa.exam_id = e.exam_id
             JOIN exam_questions eq
                ON eq.question_id = q.question_id
                AND eq.exam_id = sa.exam_id
             JOIN exam_attempts ea
                ON ea.attempt_id = sa.attempt_id
             WHERE sa.student_id = $1
                AND ea.status = 'Evaluated'
             GROUP BY e.course_id, q.topic
             ORDER BY performance_score ASC`,
            [student_id]
        );

        if (performance.rows.length === 0) {
            return res.status(200).json({
                message: "Complete an exam to receive personalized recommendations.",
                total_recommendations: 0,
                recommendations: []
            });
        }

        const recommendations = [];

        for (const item of performance.rows) {
            const score = Number(item.performance_score);

            let recommendationText;

            if (score < 60) {
                recommendationText =
                    `Your performance in ${item.topic} needs improvement. ` +
                    "Revise the fundamental concepts and practise basic questions.";
            } else if (score < 80) {
                recommendationText =
                    `You are making progress in ${item.topic}. ` +
                    "Practise more questions to improve your accuracy.";
            } else {
                recommendationText =
                    `You have performed well in ${item.topic}. ` +
                    "Try advanced questions to strengthen your understanding.";
            }

            // Avoid saving duplicate recommendations
            const existing = await pool.query(
                `SELECT recommendation_id
                 FROM recommendations
                 WHERE student_id = $1
                   AND course_id = $2
                   AND topic = $3
                   AND performance_score = $4
                 LIMIT 1`,
                [
                    student_id,
                    item.course_id,
                    item.topic,
                    score
                ]
            );

            let savedRecommendation;

            if (existing.rows.length > 0) {
                savedRecommendation = await pool.query(
                    `SELECT *
                     FROM recommendations
                     WHERE recommendation_id = $1`,
                    [existing.rows[0].recommendation_id]
                );
            } else {
                savedRecommendation = await pool.query(
                    `INSERT INTO recommendations (
                        student_id,
                        course_id,
                        topic,
                        recommendation_text,
                        performance_score
                    )
                    VALUES ($1, $2, $3, $4, $5)
                    RETURNING *`,
                    [
                        student_id,
                        item.course_id,
                        item.topic,
                        recommendationText,
                        score
                    ]
                );
            }

            recommendations.push({
                ...savedRecommendation.rows[0],
                total_questions: item.total_questions,
                correct_answers: item.correct_answers
            });
        }

        return res.status(200).json({
            message: "Personalized recommendations generated successfully",
            total_recommendations: recommendations.length,
            recommendations
        });

    } catch (error) {
        console.error("Recommendation generation error:", error.message);

        return res.status(500).json({
            message: "Server error while generating recommendations"
        });
    }
};


// ==================================
// EXPORT FUNCTIONS
// ==================================

module.exports = {
    generateRecommendations
};