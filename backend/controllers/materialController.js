const pool = require("../config/db");
const fs = require("fs");
const path = require("path");

// ==================================
// UPLOAD LEARNING MATERIAL
// ==================================

const uploadMaterial = async (req, res) => {
    try {
        const { course_id, material_title, description } = req.body;
        const instructor_id = req.user.user_id;

        if (!course_id || !material_title || !material_title.trim()) {
            return res.status(400).json({
                message: "Course ID and material title are required"
            });
        }

        if (!req.file) {
            return res.status(400).json({
                message: "Please upload a file"
            });
        }

        // Check course ownership
        const course = await pool.query(
            `SELECT course_id
             FROM courses
             WHERE course_id = $1
             AND instructor_id = $2`,
            [course_id, instructor_id]
        );

        if (course.rows.length === 0) {
            fs.unlinkSync(req.file.path);

            return res.status(403).json({
                message: "You cannot upload materials to this course"
            });
        }

        // Save material details
        const result = await pool.query(
            `INSERT INTO learning_materials
             (course_id, instructor_id, material_title,
              description, file_name, file_path, file_type)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             RETURNING *`,
            [
                course_id,
                instructor_id,
                material_title.trim(),
                description || null,
                req.file.originalname,
                req.file.filename,
                path.extname(req.file.originalname).toLowerCase()
            ]
        );

        return res.status(201).json({
            message: "Learning material uploaded successfully",
            material: result.rows[0]
        });

    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        console.error("Material upload error:", error.message);

        return res.status(500).json({
            message: "Server error while uploading material"
        });
    }
};


// ==================================
// GET COURSE LEARNING MATERIALS
// ==================================

const getCourseMaterials = async (req, res) => {
    try {
        const { course_id } = req.params;
        const user_id = req.user.user_id;
        const role = req.user.role;

        // Check course access
        let access;

        if (role === "admin") {
            access = await pool.query(
                "SELECT course_id FROM courses WHERE course_id = $1",
                [course_id]
            );
        } else if (role === "instructor") {
            access = await pool.query(
                `SELECT course_id FROM courses
                 WHERE course_id = $1 AND instructor_id = $2`,
                [course_id, user_id]
            );
        } else {
            access = await pool.query(
                `SELECT c.course_id
                 FROM courses c
                 JOIN enrollments e
                 ON c.course_id = e.course_id
                 WHERE c.course_id = $1
                 AND e.student_id = $2`,
                [course_id, user_id]
            );
        }

        if (access.rows.length === 0) {
            return res.status(403).json({
                message: "You do not have access to this course"
            });
        }

        const result = await pool.query(
            `SELECT
                material_id,
                course_id,
                material_title,
                description,
                file_name,
                file_type,
                uploaded_at
             FROM learning_materials
             WHERE course_id = $1
             ORDER BY uploaded_at DESC`,
            [course_id]
        );

        return res.status(200).json({
            message: "Learning materials retrieved successfully",
            total_materials: result.rows.length,
            materials: result.rows
        });

    } catch (error) {
        console.error("Material retrieval error:", error.message);

        return res.status(500).json({
            message: "Server error while retrieving materials"
        });
    }
};


// ==================================
// DOWNLOAD LEARNING MATERIAL
// ==================================

const downloadMaterial = async (req, res) => {
    try {
        const { material_id } = req.params;
        const user_id = req.user.user_id;
        const role = req.user.role;

        const result = await pool.query(
            `SELECT
                lm.*,
                c.instructor_id
             FROM learning_materials lm
             JOIN courses c
             ON lm.course_id = c.course_id
             WHERE lm.material_id = $1`,
            [material_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Learning material not found"
            });
        }

        const material = result.rows[0];

        let hasAccess = false;

        if (role === "admin") {
            hasAccess = true;
        } else if (role === "instructor") {
            hasAccess = Number(material.instructor_id) === Number(user_id);
        } else {
            const enrollment = await pool.query(
                `SELECT enrollment_id
                 FROM enrollments
                 WHERE student_id = $1
                 AND course_id = $2`,
                [user_id, material.course_id]
            );

            hasAccess = enrollment.rows.length > 0;
        }

        if (!hasAccess) {
            return res.status(403).json({
                message: "You do not have permission to download this material"
            });
        }

        const filePath = path.join(
            __dirname,
            "../uploads",
            path.basename(material.file_path)
        );

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                message: "File not found on server"
            });
        }

        return res.download(filePath, material.file_name);

    } catch (error) {
        console.error("Material download error:", error.message);

        return res.status(500).json({
            message: "Server error while downloading material"
        });
    }
};

// ==================================
// DELETE LEARNING MATERIAL
// ==================================

const deleteMaterial = async (req, res) => {
    try {
        const { material_id } = req.params;
        const instructor_id = req.user.user_id;

        // Delete only materials belonging to the instructor's courses
        const result = await pool.query(
            `DELETE FROM learning_materials lm
             USING courses c
             WHERE lm.course_id = c.course_id
             AND lm.material_id = $1
             AND c.instructor_id = $2
             RETURNING lm.*`,
            [material_id, instructor_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Material not found or you do not have permission to delete it"
            });
        }

        const material = result.rows[0];

        // Check whether another material uses the same file
        const remaining = await pool.query(
            `SELECT material_id
             FROM learning_materials
             WHERE file_path = $1`,
            [material.file_path]
        );

        // Delete physical file only when no other record uses it
        if (remaining.rows.length === 0) {
            const filePath = path.join(
                __dirname,
                "../uploads",
                path.basename(material.file_path)
            );

            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        return res.status(200).json({
            message: "Learning material deleted successfully"
        });

    } catch (error) {
        console.error("Material deletion error:", error.message);

        if (error.code === "23503") {
            return res.status(409).json({
                message: "Cannot delete material because related records exist."
            });
        }

        return res.status(500).json({
            message: "Server error while deleting material"
        });
    }
};

// ==================================
// EXPORT FUNCTIONS
// ==================================

module.exports = {
    uploadMaterial,
    getCourseMaterials,
    downloadMaterial,
    deleteMaterial
};