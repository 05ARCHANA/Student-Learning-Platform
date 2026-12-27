const express = require("express");
const router = express.Router();

const {
    uploadMaterial,
    getCourseMaterials,
    downloadMaterial,
    deleteMaterial
} = require("../controllers/materialController");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRole = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");

// Instructor uploads learning material
router.post(
    "/upload",
    verifyToken,
    authorizeRole("instructor"),
    upload.single("file"),
    uploadMaterial
);

// Student, instructor and admin view course materials
router.get(
    "/course/:course_id",
    verifyToken,
    authorizeRole("student", "instructor", "admin"),
    getCourseMaterials
);

// Download learning material
router.get(
    "/:material_id/download",
    verifyToken,
    authorizeRole("student", "instructor", "admin"),
    downloadMaterial
);

// Instructor deletes learning material
router.delete(
    "/:material_id",
    verifyToken,
    authorizeRole("instructor"),
    deleteMaterial
);

module.exports = router;