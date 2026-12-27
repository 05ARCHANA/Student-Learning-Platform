const pool = require("../config/db");

// ==================================
// GET ALL SUBJECTS
// ==================================

const getAllSubjects = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT * FROM subjects ORDER BY subject_name ASC`
        );

        res.status(200).json({
            message: "Subjects retrieved successfully",
            total_subjects: result.rows.length,
            subjects: result.rows
        });
    } catch (error) {
        console.error("Get subjects error:", error.message);
        res.status(500).json({ message: "Server error retrieving subjects" });
    }
};

// ==================================
// CREATE SUBJECT
// ==================================

const createSubject = async (req, res) => {
    try {
        const { subject_name, description } = req.body;

        if (!subject_name || !subject_name.trim()) {
            return res.status(400).json({
                message: "Subject name is required"
            });
        }

        const result = await pool.query(
            `INSERT INTO subjects (subject_name, description)
             VALUES ($1, $2) RETURNING *`,
            [subject_name.trim(), description || null]
        );

        res.status(201).json({
            message: "Subject created successfully",
            subject: result.rows[0]
        });
    } catch (error) {
        console.error("Create subject error:", error.message);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "Subject already exists"
            });
        }

        res.status(500).json({ message: "Server error creating subject" });
    }
};

// ==================================
// UPDATE SUBJECT
// ==================================

const updateSubject = async (req, res) => {
    try {
        const { subject_id } = req.params;
        const { subject_name, description } = req.body;

        if (subject_name === undefined && description === undefined) {
            return res.status(400).json({
                message: "Provide subject name or description"
            });
        }

        if (subject_name !== undefined &&
            (typeof subject_name !== "string" || !subject_name.trim())) {
            return res.status(400).json({
                message: "Subject name cannot be empty"
            });
        }

        const result = await pool.query(
            `UPDATE subjects
             SET subject_name = COALESCE($1, subject_name),
                 description = CASE WHEN $2 THEN $3 ELSE description END
             WHERE subject_id = $4
             RETURNING *`,
            [
                subject_name === undefined ? null : subject_name.trim(),
                description !== undefined,
                description === undefined ? null : description,
                subject_id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Subject not found" });
        }

        res.status(200).json({
            message: "Subject updated successfully",
            subject: result.rows[0]
        });
    } catch (error) {
        console.error("Update subject error:", error.message);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "Subject name already exists"
            });
        }

        res.status(500).json({ message: "Server error updating subject" });
    }
};

// ==================================
// DELETE SUBJECT
// ==================================

const deleteSubject = async (req, res) => {
    try {
        const { subject_id } = req.params;

        const result = await pool.query(
            `DELETE FROM subjects
             WHERE subject_id = $1
             RETURNING *`,
            [subject_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Subject not found" });
        }

        res.status(200).json({
            message: "Subject deleted successfully",
            subject: result.rows[0]
        });
    } catch (error) {
        console.error("Delete subject error:", error.message);
        res.status(500).json({ message: "Server error deleting subject" });
    }
};

// ==================================
// GET TOPICS BY SUBJECT
// ==================================

const getTopicsBySubject = async (req, res) => {
    try {
        const { subject_id } = req.params;

        const result = await pool.query(
            `SELECT * FROM topics
             WHERE subject_id = $1
             ORDER BY topic_name ASC`,
            [subject_id]
        );

        res.status(200).json({
            message: "Topics retrieved successfully",
            total_topics: result.rows.length,
            topics: result.rows
        });
    } catch (error) {
        console.error("Get topics error:", error.message);
        res.status(500).json({ message: "Server error retrieving topics" });
    }
};

// ==================================
// CREATE TOPIC
// ==================================

const createTopic = async (req, res) => {
    try {
        const { subject_id, topic_name, description } = req.body;

        if (!subject_id || !topic_name || !topic_name.trim()) {
            return res.status(400).json({
                message: "Subject ID and topic name are required"
            });
        }

        const result = await pool.query(
            `INSERT INTO topics (subject_id, topic_name, description)
             VALUES ($1, $2, $3) RETURNING *`,
            [subject_id, topic_name.trim(), description || null]
        );

        res.status(201).json({
            message: "Topic created successfully",
            topic: result.rows[0]
        });
    } catch (error) {
        console.error("Create topic error:", error.message);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "This topic already exists for the subject"
            });
        }

        if (error.code === "23503") {
            return res.status(404).json({ message: "Subject not found" });
        }

        res.status(500).json({ message: "Server error creating topic" });
    }
};

// ==================================
// UPDATE TOPIC
// ==================================

const updateTopic = async (req, res) => {
    try {
        const { topic_id } = req.params;
        const { topic_name, description } = req.body;

        if (topic_name === undefined && description === undefined) {
            return res.status(400).json({
                message: "Provide topic name or description"
            });
        }

        if (topic_name !== undefined &&
            (typeof topic_name !== "string" || !topic_name.trim())) {
            return res.status(400).json({
                message: "Topic name cannot be empty"
            });
        }

        const result = await pool.query(
            `UPDATE topics
             SET topic_name = COALESCE($1, topic_name),
                 description = CASE WHEN $2 THEN $3 ELSE description END
             WHERE topic_id = $4
             RETURNING *`,
            [
                topic_name === undefined ? null : topic_name.trim(),
                description !== undefined,
                description === undefined ? null : description,
                topic_id
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Topic not found" });
        }

        res.status(200).json({
            message: "Topic updated successfully",
            topic: result.rows[0]
        });
    } catch (error) {
        console.error("Update topic error:", error.message);

        if (error.code === "23505") {
            return res.status(409).json({
                message: "Topic already exists for this subject"
            });
        }

        res.status(500).json({ message: "Server error updating topic" });
    }
};

// ==================================
// DELETE TOPIC
// ==================================

const deleteTopic = async (req, res) => {
    try {
        const { topic_id } = req.params;

        const result = await pool.query(
            `DELETE FROM topics
             WHERE topic_id = $1
             RETURNING *`,
            [topic_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ message: "Topic not found" });
        }

        res.status(200).json({
            message: "Topic deleted successfully",
            topic: result.rows[0]
        });
    } catch (error) {
        console.error("Delete topic error:", error.message);
        res.status(500).json({ message: "Server error deleting topic" });
    }
};

module.exports = {
    getAllSubjects,
    createSubject,
    updateSubject,
    deleteSubject,
    getTopicsBySubject,
    createTopic,
    updateTopic,
    deleteTopic
};